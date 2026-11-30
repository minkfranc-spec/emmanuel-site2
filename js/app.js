/**
 * ACADÉMIE EMMANUEL DPV2 — Moteur JavaScript
 * Gestion des données, recherche instantanée, filtres et rendu de la liseuse.
 */

const App = {
  studies: [],

  async init() {
    await this.loadData();
    this.setupGlobalEvents();
    
    // Routage selon la page
    const path = window.location.pathname;
    if (path.endsWith('index.html') || path.endsWith('/') || path === '') {
      this.initHome();
    } else if (path.endsWith('etudes.html')) {
      this.initStudiesList();
    } else if (path.endsWith('etude.html')) {
      this.initStudyReader();
    } else if (path.endsWith('themes.html')) {
      this.initThemesPage();
    }
  },

  async loadData() {
    try {
      const response = await fetch('data/data_dpv2.json');
      if (!response.ok) throw new Error('Erreur de chargement data_dpv2.json');
      this.studies = await response.json();
    } catch (err) {
      console.error('Erreur chargement des études :', err);
      this.studies = [];
    }
  },

  setupGlobalEvents() {
    // Gestion de la recherche globale depuis la barre hero
    const heroSearchForm = document.getElementById('heroSearchForm');
    if (heroSearchForm) {
      heroSearchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = document.getElementById('heroSearchInput').value.trim();
        if (query) {
          window.location.href = `etudes.html?q=${encodeURIComponent(query)}`;
        }
      });
    }
  },

  // PAGE ACCUEIL
  initHome() {
    if (!this.studies || this.studies.length === 0) return;

    // Étude à la une (la première étude)
    const featured = this.studies[0];
    const featuredContainer = document.getElementById('featuredStudyContainer');
    if (featuredContainer && featured) {
      const firstImg = (featured.sections && featured.sections.find(s => s.image && s.image.url))?.image?.url 
        || 'https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=1200&q=80';
      
      const firstSectionExcerpt = featured.sections && featured.sections[0] 
        ? featured.sections[0].contenu.substring(0, 220) + '...' 
        : '';

      featuredContainer.innerHTML = `
        <div class="featured-card">
          <div class="featured-content">
            <div class="featured-meta">
              <span class="badge-gold">${featured.categorie.split('|')[0].trim()}</span>
              <span>•</span>
              <span>Lecture : ${featured.temps_lecture}</span>
              <span>•</span>
              <span>${featured.date}</span>
            </div>
            <h2 class="featured-title">
              <a href="etude.html?slug=${featured.slug}">${featured.titre.replace(/✨/g, '').trim()}</a>
            </h2>
            <p class="featured-subtitle">${featured.sous_titre}</p>
            <div class="featured-actions">
              <a href="etude.html?slug=${featured.slug}" class="btn-primary">
                <span>Étudier maintenant</span>
                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
              </a>
              ${featured.audio && featured.audio !== 'lien audio' ? `
                <a href="etude.html?slug=${featured.slug}#audio" class="btn-outline">
                  <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  <span>Écouter l'audio</span>
                </a>
              ` : ''}
            </div>
          </div>
          <div class="featured-media">
            <img src="${firstImg}" alt="${featured.titre}">
            <div class="featured-badge-listen">
              <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/></svg>
              <span>Enseignement Magistral DPV2</span>
            </div>
          </div>
        </div>
      `;
    }

    // Dernières études dans la grille
    const recentGrid = document.getElementById('recentStudiesGrid');
    if (recentGrid) {
      recentGrid.innerHTML = this.studies.map(study => this.renderStudyCard(study)).join('');
    }
  },

  // PAGE CATALOGUE ÉTUDES & RECHERCHE
  initStudiesList() {
    const grid = document.getElementById('allStudiesGrid');
    const searchInput = document.getElementById('catalogSearchInput');
    const countLabel = document.getElementById('resultsCount');
    const categoryFilter = document.getElementById('categoryFilter');

    // Récupérer le paramètre de recherche depuis l'URL
    const urlParams = new URLSearchParams(window.location.search);
    const initialQuery = urlParams.get('q') || '';
    if (searchInput && initialQuery) {
      searchInput.value = initialQuery;
    }

    // Remplir dynamiquement les options du filtre de catégories si présent
    if (categoryFilter) {
      const allCategories = new Set();
      this.studies.forEach(s => {
        if (s.categorie) {
          s.categorie.split('|').forEach(c => {
            const clean = c.trim();
            if (clean) allCategories.add(clean);
          });
        }
      });

      // Sauvegarder la valeur sélectionnée actuelle
      const currentVal = categoryFilter.value;
      categoryFilter.innerHTML = '<option value="">Tous les Thèmes & Disciplines</option>';
      Array.from(allCategories).sort().forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        categoryFilter.appendChild(opt);
      });
      if (currentVal) categoryFilter.value = currentVal;
    }

    const render = () => {
      const q = (searchInput ? searchInput.value : '').toLowerCase().trim();
      const selectedCategory = categoryFilter ? categoryFilter.value : '';

      const filtered = this.studies.filter(study => {
        const matchQuery = !q || 
          study.titre.toLowerCase().includes(q) ||
          study.sous_titre.toLowerCase().includes(q) ||
          study.categorie.toLowerCase().includes(q) ||
          study.sections.some(s => s.intertitre.toLowerCase().includes(q) || s.contenu.toLowerCase().includes(q));

        const matchCat = !selectedCategory || study.categorie.toLowerCase().includes(selectedCategory.toLowerCase());

        return matchQuery && matchCat;
      });

      if (countLabel) {
        countLabel.textContent = `${filtered.length} enseignement${filtered.length > 1 ? 's' : ''} disponible${filtered.length > 1 ? 's' : ''}`;
      }

      if (filtered.length === 0) {
        grid.innerHTML = `
          <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem;">
            <p style="font-size: 1.2rem; color: var(--text-muted); margin-bottom: 1rem;">Aucun enseignement ne correspond à votre recherche.</p>
            <button onclick="document.getElementById('catalogSearchInput').value=''; document.getElementById('categoryFilter').value=''; window.dispatchEvent(new Event('study-filter-reset'));" class="btn-outline">Réinitialiser les filtres</button>
          </div>
        `;
      } else {
        grid.innerHTML = filtered.map(study => this.renderStudyCard(study)).join('');
      }
    };

    if (searchInput) searchInput.addEventListener('input', render);
    if (categoryFilter) categoryFilter.addEventListener('change', render);
    window.addEventListener('study-filter-reset', render);

    render();
  },

  // RENDU D'UNE CARTE D'ÉTUDE
  renderStudyCard(study) {
    const imgUrl = (study.sections && study.sections.find(s => s.image && s.image.url))?.image?.url 
      || 'https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=800&q=80';
    const mainCategory = study.categorie.split('|')[0].trim();

    return `
      <article class="study-card">
        <div class="study-card-img">
          <img src="${imgUrl}" alt="${study.titre}" loading="lazy">
          <span class="study-badge-category">${mainCategory}</span>
        </div>
        <div class="study-card-body">
          <div class="study-meta">
            <span>⏱️ ${study.temps_lecture}</span>
            <span>•</span>
            <span>📅 ${study.date}</span>
          </div>
          <h3 class="study-card-title">
            <a href="etude.html?slug=${study.slug}">${study.titre.replace(/✨/g, '').trim()}</a>
          </h3>
          <p class="study-card-excerpt">${study.sous_titre}</p>
          <div class="study-card-footer">
            <span style="font-size: 0.8rem; color: var(--text-light);">${study.sections ? study.sections.length : 0} chapitres</span>
            <a href="etude.html?slug=${study.slug}" class="link-read">
              <span>Lire le cours</span>
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
            </a>
          </div>
        </div>
      </article>
    `;
  },

  // PAGE LISEUSE D'ÉTUDE (etude.html)
  initStudyReader() {
    const urlParams = new URLSearchParams(window.location.search);
    const slug = urlParams.get('slug') || (this.studies[0] ? this.studies[0].slug : null);

    const study = this.studies.find(s => s.slug === slug) || this.studies[0];
    if (!study) {
      document.body.innerHTML = '<div class="container" style="padding: 5rem 0; text-align: center;"><h2>Étude introuvable.</h2><a href="etudes.html" class="btn-primary">Retour au catalogue</a></div>';
      return;
    }

    // Remplissage En-tête
    document.title = `${study.titre.replace(/✨/g, '').trim()} — Académie Emmanuel DPV2`;
    
    const catBadge = document.getElementById('studyCategoryBadge');
    if (catBadge) catBadge.textContent = study.categorie;

    const titleEl = document.getElementById('studyTitle');
    if (titleEl) titleEl.textContent = study.titre.replace(/✨/g, '').trim();

    const subTitleEl = document.getElementById('studySubtitle');
    if (subTitleEl) subTitleEl.textContent = study.sous_titre;

    const readTimeEl = document.getElementById('studyReadingTime');
    if (readTimeEl) readTimeEl.textContent = study.temps_lecture;

    const dateEl = document.getElementById('studyDate');
    if (dateEl) dateEl.textContent = study.date;

    // Audio
    const audioContainer = document.getElementById('studyAudioContainer');
    if (audioContainer && study.audio && study.audio !== 'lien audio') {
      audioContainer.innerHTML = `
        <div class="audio-player-banner" id="audio">
          <div class="audio-label">
            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/></svg>
            <span>Écouter la version audio intégrale transmise de l'étude</span>
          </div>
          <audio controls preload="metadata">
            <source src="${study.audio}" type="audio/mp4">
            <source src="${study.audio}" type="audio/mpeg">
            Votre navigateur ne supporte pas l'élément audio.
          </audio>
        </div>
      `;
    }

    // Sommaire
    const tocList = document.getElementById('tocList');
    if (tocList && study.sections) {
      tocList.innerHTML = study.sections.map((sec, idx) => `
        <li>
          <a href="#section-${sec.numero || idx+1}">${sec.intertitre}</a>
        </li>
      `).join('');
    }

    // Contenu des sections
    const contentContainer = document.getElementById('studySectionsContent');
    if (contentContainer && study.sections) {
      contentContainer.innerHTML = study.sections.map((sec, idx) => {
        // Traiter les paragraphes et les citations bibliques [AMP]
        const formattedContent = sec.contenu.split('\n\n').map(p => {
          let text = p;
          // Mettre en gras les notions entre **notion**
          text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
          // Mettre en italique les termes grecs/hébreux/latins entre *terme*
          text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
          // Mettre en évidence les citations bibliques avec [AMP]
          if (text.includes('[AMP]')) {
            return `<div class="scripture-quote">${text}</div>`;
          }
          return `<p>${text}</p>`;
        }).join('');

        let imageMarkup = '';
        if (sec.image && sec.image.url && sec.image.url !== 'lien image') {
          imageMarkup = `
            <figure class="figure-editorial">
              <img src="${sec.image.url}" alt="${sec.image.legende || 'Illustration de l\'étude'}" loading="lazy">
              ${sec.image.legende ? `<figcaption class="figure-caption"><span>📷</span> <span>${sec.image.legende}</span></figcaption>` : ''}
            </figure>
          `;
        }

        return `
          <section class="reader-section" id="section-${sec.numero || idx+1}">
            <h2 class="section-intertitre">${sec.intertitre}</h2>
            ${imageMarkup}
            <div class="section-body">
              ${formattedContent}
            </div>
          </section>
        `;
      }).join('');
    }

    // Punchline
    const punchlineBox = document.getElementById('studyPunchlineBox');
    if (punchlineBox && study.punchline) {
      punchlineBox.innerHTML = `
        <div class="punchline-box">
          <p class="punchline-text">${study.punchline}</p>
          <span class="punchline-tag">— Révélation pastorale fondamentale</span>
        </div>
      `;
    }
  },

  // PAGE THÈMES & CURSUS (DYNAMIQUE)
  initThemesPage() {
    const themesContainer = document.getElementById('themesListContainer');
    if (!themesContainer) return;

    // Métadonnées / descriptions par défaut pour les thèmes connus
    const themeMetadata = {
      "HISTOIRE DE L'ÉGLISE": {
        desc: "Les réveils, les conciles, les réformes et les tournants majeurs de la foi à travers les siècles.",
        icon: '📜'
      },
      "JUSTIFICATION PAR LA FOI": {
        desc: "L'émancipation du légalisme et la découverte de la justice imputée par la seule grâce en Jésus-Christ.",
        icon: '⚖️'
      },
      "VIE CHRÉTIENNE": {
        desc: "Sanctification quotidienne, foi active, autorité royale et communion fraternelle vivante.",
        icon: '🌿'
      },
      "THÉOLOGIE SYSTÉMATIQUE": {
        desc: "Étude rationnelle et révélée de la nature divine, des décrets éternels et de la cosmologie biblique.",
        icon: '🏛️'
      },
      "ATTRIBUTS DIVINS": {
        desc: "Contemplation des perfections incommunicables et communicables de l’Éternel Tout-Suffisant.",
        icon: '✨'
      },
      "APOLOGÉTIQUE": {
        desc: "Défense argumentée de la foi chrétienne face aux philosophies antiques et idéologies contemporaines.",
        icon: '🛡️'
      }
    };

    // Calcul dynamique de chaque catégorie et comptage des enseignements associés
    const categoriesMap = new Map();

    this.studies.forEach(study => {
      if (study.categorie) {
        study.categorie.split('|').forEach(rawCat => {
          const cat = rawCat.trim();
          if (cat) {
            const current = categoriesMap.get(cat) || { count: 0, sampleTitle: study.titre };
            current.count += 1;
            categoriesMap.set(cat, current);
          }
        });
      }
    });

    // Mettre à jour l'en-tête du nombre de thèmes si l'élément existe
    const heading = document.getElementById('themesHeading');
    if (heading && categoriesMap.size > 0) {
      heading.textContent = `Les ${categoriesMap.size} Piliers & Cursus de l'Académie`;
    }

    if (categoriesMap.size === 0) {
      themesContainer.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; color: var(--text-muted);">Aucun thème disponible pour le moment.</p>';
      return;
    }

    // Affichage des cartes de thèmes dynamiques
    const htmlCards = [];
    categoriesMap.forEach((info, categoryName) => {
      const meta = themeMetadata[categoryName] || {
        desc: `Parcours thématique approfondi tiré des enseignements de l'Académie (ex: ${info.sampleTitle.replace(/✨|⚔️/g, '').trim()}).`,
        icon: '📖'
      };

      const countText = `${info.count} cours disponible${info.count > 1 ? 's' : ''}`;

      htmlCards.push(`
        <div class="theme-card">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
            <div class="theme-icon" style="margin-bottom: 0;">${meta.icon}</div>
            <span class="badge-gold" style="font-size: 0.75rem;">${countText}</span>
          </div>
          <h3 class="theme-title" style="text-transform: capitalize;">${categoryName.toLowerCase()}</h3>
          <p class="theme-desc">${meta.desc}</p>
          <a href="etudes.html?q=${encodeURIComponent(categoryName)}" class="link-read" style="margin-top: 1.2rem;">
            <span>Explorer les cours</span>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
          </a>
        </div>
      `);
    });

    themesContainer.innerHTML = htmlCards.join('');
  }
};

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
