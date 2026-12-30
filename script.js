(() => {
    'use strict';

    const EMAIL = 'iandolorito16@gmail.com';
    // Optional: paste a Formspree (https://formspree.io/f/...) or Web3Forms endpoint to send form messages in-page.
    // When left empty, the contact form falls back to opening a pre-filled mailto: draft.
    const FORM_ENDPOINT = 'https://formspree.io/f/mjyrzvee';
    const root = document.documentElement;
    root.classList.add('js');
    const themeToggle = document.getElementById('themeToggle');

    const themeMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const themeColor = document.querySelector('meta[name="theme-color"]');
    let themeTimer;
    let themeTransition;
    let queuedTheme;
    let themeRevision = 0;
    function readSavedTheme() {
        try {
            const saved = localStorage.getItem('ian-portfolio-theme');
            return saved === 'dark' || saved === 'light' ? saved : null;
        } catch (_) { return null; /* Storage is optional. */ }
    }
    let savedTheme = readSavedTheme();
    function preferredTheme() {
        return savedTheme || 'dark';
    }
    function renderTheme(theme) {
        root.dataset.theme = theme;
        if (themeColor) themeColor.content = getComputedStyle(root).getPropertyValue('--background').trim();
        if (themeToggle) {
            themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
            const label = `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`;
            themeToggle.setAttribute('aria-label', label);
            themeToggle.title = label;
        }
    }
    function applyTheme(theme, animate = false) {
        if (themeTransition) {
            if (animate && !themeMotion.matches) {
                queuedTheme = theme;
                return;
            }
            themeTransition.skipTransition();
            themeTransition = null;
        }
        queuedTheme = null;
        window.clearTimeout(themeTimer);
        root.classList.remove('theme-changing', 'theme-crossfade');
        const revision = ++themeRevision;
        if (!animate || themeMotion.matches || theme === root.dataset.theme) {
            renderTheme(theme);
            return;
        }
        if (typeof document.startViewTransition === 'function') {
            root.classList.add('theme-crossfade');
            const transition = document.startViewTransition(() => {
                if (revision === themeRevision) renderTheme(theme);
            });
            themeTransition = transition;
            // A skipped capture can reject ready even though its update still completes.
            transition.ready.catch(() => {});
            transition.finished.catch(() => {}).then(() => {
                if (themeTransition !== transition) return;
                themeTransition = null;
                root.classList.remove('theme-crossfade');
                const nextTheme = queuedTheme;
                queuedTheme = null;
                if (nextTheme) applyTheme(nextTheme, true);
            });
        } else {
            root.classList.add('theme-changing');
            // Establish the starting colors before changing them in older browsers.
            void root.offsetWidth;
            renderTheme(theme);
            themeTimer = window.setTimeout(() => root.classList.remove('theme-changing'), 300);
        }
    }
    applyTheme(preferredTheme());
    themeToggle?.addEventListener('click', () => {
        savedTheme = (savedTheme || root.dataset.theme) === 'dark' ? 'light' : 'dark';
        applyTheme(savedTheme, true);
        try { localStorage.setItem('ian-portfolio-theme', savedTheme); } catch (_) { /* Keep the session preference. */ }
    });
    window.addEventListener('storage', (event) => {
        if (event.key !== 'ian-portfolio-theme' && event.key !== null) return;
        savedTheme = readSavedTheme();
        applyTheme(preferredTheme(), true);
    });
    window.addEventListener('pageshow', () => {
        savedTheme = readSavedTheme();
        applyTheme(preferredTheme());
    });
    themeMotion.addEventListener('change', () => {
        if (themeMotion.matches) {
            applyTheme(preferredTheme());
        }
    });

    const menuToggle = document.getElementById('menuToggle');
    const mainNav = document.getElementById('mainNav');
    function setMenu(open, returnFocus = false) {
        if (!menuToggle || !mainNav) return;
        mainNav.classList.toggle('is-open', open);
        menuToggle.classList.toggle('is-open', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
        if (open) mainNav.querySelector('a')?.focus();
        if (returnFocus) menuToggle.focus();
    }
    menuToggle?.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
    mainNav?.addEventListener('click', (event) => {
        if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('click', (event) => {
        if (mainNav && menuToggle && !mainNav.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && menuToggle?.getAttribute('aria-expanded') === 'true') setMenu(false, true);
    });
    window.matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false));
    document.querySelector('.site-header')?.addEventListener('focusout', (event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(false);
    });
    if (mainNav && 'IntersectionObserver' in window) {
        const navLinks = [...mainNav.querySelectorAll('a[href^="#"]')];
        const sections = [...document.querySelectorAll('main > section[id]')];
        const navigationObserver = new IntersectionObserver(() => {
            const marker = window.innerHeight * 0.3;
            const active = sections.filter((section) => section.getBoundingClientRect().top <= marker).pop();
            navLinks.forEach((link) => {
                if (link.hash === '#' + active?.id) link.setAttribute('aria-current', 'location');
                else link.removeAttribute('aria-current');
            });
        }, { rootMargin: '-30% 0px -69% 0px' });
        sections.forEach((section) => navigationObserver.observe(section));
    }

    const filters = [...document.querySelectorAll('[data-filter]')];
    const projects = [...document.querySelectorAll('.project[data-category]')];
    const workCount = document.getElementById('workCount');
    const allCount = document.querySelector('[data-filter="all"] span');
    if (allCount) allCount.textContent = String(projects.length).padStart(2, '0');
    let initializedFilters = false;
    function filterProjects(filter) {
        const category = filter.dataset.filter;
        let visibleCount = 0;
        projects.forEach((project) => {
            const visible = category === 'all' || project.dataset.category.split(/\s+/).includes(category);
            project.hidden = !visible;
            project.classList.remove('is-filtered-in');
            if (visible) {
                visibleCount++;
                if (initializedFilters && !themeMotion.matches) {
                    void project.offsetWidth;
                    project.classList.add('is-filtered-in');
                }
            }
        });
        initializedFilters = true;
        filters.forEach((button) => {
            button.setAttribute('aria-pressed', String(button === filter));
            button.classList.toggle('is-active', button === filter);
        });
        if (workCount) workCount.textContent = `${visibleCount} project${visibleCount === 1 ? '' : 's'}`;
    }
    filters.forEach((filter) => filter.addEventListener('click', () => filterProjects(filter)));
    const initialFilter = filters.find((filter) => filter.getAttribute('aria-pressed') === 'true');
    if (initialFilter) filterProjects(initialFilter);
    document.querySelectorAll('a[href="#batang-handa"]').forEach((link) => {
        link.addEventListener('click', () => {
            if (document.getElementById('batang-handa')?.hidden) {
                filters.find((filter) => filter.dataset.filter === 'all')?.click();
            }
        });
    });

    // Keep the desktop layout while filling the space between the preview bars.
    const previewCanvas = document.querySelector('.inline-preview-canvas');
    const inlinePreview = previewCanvas?.querySelector('.inline-preview-frame');
    if (previewCanvas && inlinePreview) {
        inlinePreview.addEventListener('load', () => previewCanvas.classList.add('is-loaded'));
        const desktopWidth = Number(inlinePreview.getAttribute('width')) || 1440;
        let lastPreviewWidth = 0;
        let lastPreviewHeight = 0;
        function fitDesktopPreview(bounds = previewCanvas.getBoundingClientRect()) {
            const { width: availableWidth, height: availableHeight } = bounds;
            // Filters temporarily hide the card. Keep its scale until it is visible again.
            if (availableWidth <= 0 || availableHeight <= 0) return;
            if (availableWidth === lastPreviewWidth && availableHeight === lastPreviewHeight) return;
            lastPreviewWidth = availableWidth;
            lastPreviewHeight = availableHeight;
            const scale = availableWidth / desktopWidth;
            inlinePreview.style.width = `${desktopWidth}px`;
            inlinePreview.style.height = `${Math.ceil(availableHeight / scale)}px`;
            inlinePreview.style.transform = `scale(${scale})`;
        }
        fitDesktopPreview();
        if ('ResizeObserver' in window) {
            const previewObserver = new window.ResizeObserver((entries) => {
                entries.forEach((entry) => fitDesktopPreview(entry.contentRect));
            });
            previewObserver.observe(previewCanvas);
        } else {
            window.addEventListener('resize', () => fitDesktopPreview());
            filters.forEach((filter) => filter.addEventListener('click', () => fitDesktopPreview()));
        }
    }

    // The toolkit stays readable without JavaScript; buttons add a closer look.
    const toolDescriptions = {
        HTML: 'Structured semantic, accessible interfaces for this portfolio and Laravel Blade views, including landmarks, forms, and native dialogs.',
        CSS: 'Designed responsive layouts, dark and light theme tokens, and custom UI illustrations without external CSS frameworks.',
        JavaScript: 'Built interactive project filtering, a keyboard-navigable GitHub calendar, and 10 automated tests for the Batang Handa Feedback API.',
        React: 'Built the Club Budget Tracking System frontend with reusable components, Vite, and Lucide React icons.',
        Bootstrap: 'Used to quickly assemble responsive grids, forms, and clean UI components for web projects.',
        PHP: 'Powered server-side request handling and attendance validation logic for the RFID Attendance Tracker.',
        Laravel: 'Structured routes, RFID scan matching, duplicate-entry checks, and filterable attendance reports in the RFID Attendance Tracker.',
        'Node.js': 'Built the Express.js backend for the Club Budget Tracking System and the ratings and reviews API for Batang Handa.',
        Supabase: 'Connected the Batang Handa Flutter app to managed backend services and cloud data storage.',
        MySQL: 'Stored collections, expenses, officers, and receipt records for the Club Budget Tracking System.',
        PostgreSQL: 'Stored Batang Handa app ratings and reviews and calculated average scores and per-star review counts.',
        SQLite: 'Handled offline-first local storage on Android devices in the Batang Handa Flutter app.',
        Flutter: 'Main developer of the Batang Handa Android app, building five interactive disaster-preparedness lessons with local SQLite storage.',
        'React Native': 'Exploring cross-platform mobile development using React component patterns and native UI primitives.',
        Expo: 'Streamlined React Native app setup, live device previews, and cross-platform builds.',
        Git: 'Tracked code history, branches, and collaborative changes across web and mobile projects.',
        GitHub: 'Hosted source code, managed repositories, and deployed this portfolio via GitHub Pages.',
        Docker: 'Containerized local development environments and services for consistent setups.',
        Vercel: 'Deployed and previewed frontend web projects with fast, automated builds.',
        Python: 'Used for scripting, automation exercises, and strengthening core programming fundamentals.',
        Postman: 'Tested REST endpoints, JWT authentication flows, and error handling for Node.js and Laravel APIs.',
        Codex: 'Used for AI-assisted coding, refactoring, and speeding up implementation and debugging workflows.',
        Claude: 'Used for architecture planning, code reviews, debugging, and writing cleaner documentation.',
        Figma: 'Planned page layouts, visual hierarchy, and interface prototypes before moving into code.',
        'Adobe Photoshop': 'Edited portraits, prepared project visuals, and refined raster assets for web and mobile interfaces.',
        Canva: 'Created presentation decks, documentation visuals, and supporting graphics for academic and project showcases.',
        Gemini: 'Used to brainstorm design concepts, generate visual ideas, and refine copy and UI assets.'
    };
    document.querySelectorAll('.skill-group').forEach((group, index) => {
        const summary = group.querySelector('summary');
        const body = group.querySelector('.skill-body');
        const tags = group.querySelector('.skill-tags');
        const description = group.querySelector('.skill-body > p');
        if (!summary || !body || !tags || !description) return;
        description.id ||= `skill-description-${index + 1}`;
        description.setAttribute('role', 'status');
        description.setAttribute('aria-live', 'polite');
        description.setAttribute('aria-atomic', 'true');
        const groupName = summary.querySelector('span:not(.skill-number):not(.skill-toggle)')?.textContent.trim() || 'Development';
        tags.setAttribute('role', 'group');
        tags.setAttribute('aria-label', `${groupName} tools`);
        let anim = null;
        let hoverTimer = null;
        let pinned = group.hasAttribute('open');
        let suppressedHover = false;
        function animateGroup(shouldOpen) {
            if (anim) {
                anim.cancel();
                anim = null;
            }
            if (themeMotion.matches || typeof body.animate !== 'function') {
                group.open = shouldOpen;
                return;
            }
            if (shouldOpen) {
                if (group.open) return;
                group.open = true;
                const endHeight = body.scrollHeight;
                anim = body.animate([
                    { height: '0px', opacity: 0, transform: 'translateY(-6px)', paddingBottom: '0px' },
                    { height: `${endHeight}px`, opacity: 1, transform: 'translateY(0)', paddingBottom: getComputedStyle(body).paddingBottom }
                ], { duration: 280, easing: 'cubic-bezier(.2, .7, .2, 1)' });
                anim.onfinish = () => { anim = null; };
            } else {
                if (!group.open) return;
                const startHeight = body.offsetHeight;
                const startPad = getComputedStyle(body).paddingBottom;
                anim = body.animate([
                    { height: `${startHeight}px`, opacity: 1, transform: 'translateY(0)', paddingBottom: startPad },
                    { height: '0px', opacity: 0, transform: 'translateY(-4px)', paddingBottom: '0px' }
                ], { duration: 220, easing: 'cubic-bezier(.2, .7, .2, 1)' });
                anim.onfinish = () => {
                    group.open = false;
                    anim = null;
                };
            }
        }
        summary.addEventListener('click', (event) => {
            event.preventDefault();
            window.clearTimeout(hoverTimer);
            if (group.open) {
                pinned = false;
                suppressedHover = true;
                animateGroup(false);
            } else {
                pinned = true;
                suppressedHover = false;
                animateGroup(true);
            }
        });
        group.addEventListener('pointerenter', (event) => {
            if (event.pointerType !== 'mouse' || suppressedHover || group.open) return;
            window.clearTimeout(hoverTimer);
            hoverTimer = window.setTimeout(() => animateGroup(true), 70);
        });
        group.addEventListener('pointerleave', (event) => {
            if (event.pointerType !== 'mouse') return;
            window.clearTimeout(hoverTimer);
            suppressedHover = false;
            if (!pinned && group.open) animateGroup(false);
        });
        [...tags.children].forEach((chip) => {
            if (chip.tagName !== 'SPAN') return;
            const name = [...chip.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join('').trim();
            if (!toolDescriptions[name]) return;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'skill-chip';
            button.setAttribute('aria-label', name);
            button.setAttribute('aria-pressed', 'false');
            button.setAttribute('aria-describedby', description.id);
            button.append(...chip.childNodes);
            button.querySelector('b')?.setAttribute('aria-hidden', 'true');
            chip.replaceWith(button);
            button.addEventListener('click', () => {
                pinned = true;
                tags.querySelectorAll('.skill-chip').forEach((tool) => tool.setAttribute('aria-pressed', String(tool === button)));
                description.textContent = toolDescriptions[name];
            });
        });
    });

    const projectInfo = {
        batang: {
            eyebrow: 'Android / Team capstone project',
            description: 'A free Android app for children in Ligao City. Families and teachers can use the lessons together at home or in the classroom.',
            website: inlinePreview?.src,
            details: [
                ['My role', 'Served as the main developer of the Flutter app for our three-person capstone team, connecting it to Supabase for backend services and SQLite for local storage on Android devices.'],
                ['Outcome', 'Completed and officially handed over to our client, the Ligao City CDRRMO (City Disaster Risk Reduction and Management Office).'],
                ['Five lessons', 'Children explore natural hazards, safety steps before and after a disaster, climate change, emergency kits, and basic first aid.'],
                ['Feedback API & testing', 'Built a companion Node.js and PostgreSQL API for ratings and reviews, backed by 10 automated JavaScript tests covering double-submission prevention and draft preservation after network failures.'],
                ['Availability', 'The project website offers the Android download, installation instructions, and a feedback form.']
            ]
        },
        budget: {
            eyebrow: 'Full-stack web app / Club finances',
            description: 'The Bicol College Shooting Club treasurer can record collections and expenses, see how much money remains, and manage club activities and officers in one place.',
            details: [
                ['My role', 'Designed and built the full-stack web application end-to-end, from the React interface and JWT authentication to the Express API and MySQL database schema.'],
                ['Receipts and reports', 'The treasurer can upload receipts (processed with Multer and Sharp) and generate liquidation reports as PDF files or editable Word documents.']
            ],
            stack: [
                ['Frontend', 'React.js, Vite, JavaScript, CSS, Lucide React'],
                ['Backend', 'Node.js, Express.js'],
                ['Database', 'MySQL / MariaDB (XAMPP)'],
                ['Authentication', 'JWT, bcrypt.js'],
                ['File management', 'Multer, Sharp'],
                ['Report generation', 'PDFMake, DOCX'],
                ['API', 'RESTful API']
            ]
        },
        attendance: {
            eyebrow: 'Web / School administration',
            description: 'A PHP and Laravel application that records attendance when students tap their RFID cards.',
            details: [
                ['Check-in', 'Matches each RFID scan to a student record, saves the arrival time, and automatically flags arrivals after 7:30 a.m. as late.'],
                ['Record checks', 'Rejects unregistered cards and blocks repeat scans on the same day so attendance logs stay accurate.'],
                ['Reports', 'Staff can search by name or student ID and filter attendance summaries by date range, grade, section, and academic track.']
            ]
        },
        portfolio: {
            eyebrow: 'Web / Personal project',
            description: 'I designed and built this responsive portfolio with HTML, CSS, and JavaScript and published it on GitHub Pages.',
            details: [
                ['Navigation', 'Project filters and detail views let visitors explore the work without leaving the page.'],
                ['Preferences', 'The site remembers your color theme and respects your device’s reduced motion setting.'],
                ['GitHub activity', 'The calendar loads as you scroll near it. Use the arrow keys to move by day or week, or retry a failed request without reloading the page.']
            ]
        }
    };
    const dialog = document.getElementById('projectDialog');
    const dialogContact = document.getElementById('dialogContact');
    let dialogTrigger;
    let restoreDialogFocus = true;
    let modalPreviewObserver = null;
    function clearLivePreview() {
        modalPreviewObserver?.disconnect();
        modalPreviewObserver = null;
        dialog?.querySelector('.live-preview')?.remove();
        dialog?.classList.remove('has-live-preview', 'is-certificate-dialog');
        if (dialogContact) dialogContact.hidden = false;
    }
    function addLivePreview(website, details) {
        const preview = document.createElement('div');
        preview.className = 'live-preview';
        const toolbar = document.createElement('div');
        toolbar.className = 'preview-toolbar';
        const options = document.createElement('div');
        options.className = 'preview-viewport-options';
        options.setAttribute('role', 'group');
        options.setAttribute('aria-label', 'Preview width');
        const stage = document.createElement('div');
        stage.className = 'preview-stage';
        stage.dataset.size = 'desktop';
        const viewport = document.createElement('div');
        viewport.className = 'preview-viewport';
        viewport.dataset.size = 'desktop';
        const frame = document.createElement('iframe');
        frame.className = 'live-preview-frame';
        frame.title = 'Batang Handa live website preview';
        frame.src = website;
        frame.loading = 'lazy';
        frame.referrerPolicy = 'no-referrer';
        frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups');
        const DESKTOP_WIDTH = 1440;
        const MOBILE_WIDTH = 390;
        function syncModalPreview() {
            const availableWidth = viewport.clientWidth;
            const availableHeight = viewport.clientHeight;
            if (availableWidth <= 0 || availableHeight <= 0) return;
            const targetWidth = viewport.dataset.size === 'mobile' ? MOBILE_WIDTH : DESKTOP_WIDTH;
            const scale = Math.min(1, availableWidth / targetWidth);
            const renderWidth = scale < 1 ? targetWidth : availableWidth;
            frame.style.width = `${renderWidth}px`;
            frame.style.height = `${Math.ceil(availableHeight / scale)}px`;
            frame.style.transform = scale < 1 ? `scale(${scale})` : '';
        }
        ['desktop', 'mobile'].forEach((size) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'preview-size-button';
            button.dataset.size = size;
            button.textContent = size === 'desktop' ? 'Desktop' : 'Mobile';
            button.setAttribute('aria-pressed', String(size === 'desktop'));
            button.addEventListener('click', () => {
                stage.dataset.size = size;
                viewport.dataset.size = size;
                options.querySelectorAll('.preview-size-button').forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
                requestAnimationFrame(syncModalPreview);
            });
            options.append(button);
        });
        const link = document.createElement('a');
        link.className = 'preview-open-link';
        link.href = website;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Open full website';
        toolbar.append(options, link);
        viewport.append(frame);
        stage.append(viewport);
        const note = document.createElement('p');
        note.className = 'preview-note';
        note.textContent = 'Live website preview. Open the full site if it does not load here.';
        preview.append(toolbar, stage, note);
        details.before(preview);
        dialog.classList.add('has-live-preview');
        if ('ResizeObserver' in window) {
            modalPreviewObserver = new window.ResizeObserver(() => syncModalPreview());
            modalPreviewObserver.observe(viewport);
        } else {
            requestAnimationFrame(syncModalPreview);
        }
    }
    document.querySelectorAll('[data-project]').forEach((trigger) => {
        trigger.addEventListener('click', () => {
            const info = projectInfo[trigger.dataset.project];
            if (!dialog || !info) return;
            clearLivePreview();
            dialogTrigger = trigger;
            restoreDialogFocus = true;
            const card = trigger.closest('.project');
            const repository = card.querySelector('.project-source')?.href;
            const fields = { dialogEyebrow: info.eyebrow, dialogTitle: card.querySelector('h3').textContent, dialogDescription: info.description };
            Object.entries(fields).forEach(([id, text]) => {
                const field = document.getElementById(id);
                if (field) field.textContent = text;
            });
            const details = document.getElementById('dialogDetails');
            if (details) {
                if (info.website) addLivePreview(info.website, details);
                details.replaceChildren();
                info.details.forEach(([label, value]) => {
                    const row = document.createElement('div');
                    row.className = 'dialog-detail';
                    const term = document.createElement('h3');
                    const description = document.createElement('p');
                    term.textContent = label;
                    description.textContent = value;
                    row.append(term, description);
                    details.append(row);
                });
                if (info.stack) {
                    const section = document.createElement('div');
                    section.className = 'dialog-detail';
                    const heading = document.createElement('h3');
                    heading.textContent = 'Tech stack';
                    const stack = document.createElement('dl');
                    stack.className = 'project-stack';
                    info.stack.forEach(([category, technologies]) => {
                        const term = document.createElement('dt');
                        const value = document.createElement('dd');
                        term.textContent = category;
                        value.textContent = technologies;
                        stack.append(term, value);
                    });
                    section.append(heading, stack);
                    details.append(section);
                }
                if (repository) {
                    const row = document.createElement('div');
                    row.className = 'dialog-detail';
                    const term = document.createElement('h3');
                    const link = document.createElement('a');
                    term.textContent = 'Source';
                    link.className = 'text-link';
                    link.textContent = 'View source on GitHub';
                    link.href = repository;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    row.append(term, link);
                    details.append(row);
                }
            }
            if (typeof dialog.showModal === 'function') dialog.showModal();
            else dialog.setAttribute('open', '');
            dialog.scrollTop = 0;
            document.body.classList.add('dialog-open');
        });
    });
    document.querySelectorAll('[data-certificate]').forEach((link) => {
        link.addEventListener('click', (event) => {
            if (!dialog || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            const card = link.closest('.certificate-card');
            const previewImg = card?.querySelector('.certificate-preview img');
            if (!card || !previewImg) return;
            event.preventDefault();
            clearLivePreview();
            dialogTrigger = link;
            restoreDialogFocus = true;
            dialog.classList.add('is-certificate-dialog');
            if (dialogContact) dialogContact.hidden = true;
            const fields = {
                dialogEyebrow: card.querySelector('.eyebrow')?.textContent || 'Certificate',
                dialogTitle: card.querySelector('h4')?.textContent || 'Certificate',
                dialogDescription: card.querySelector('.certificate-description')?.textContent || ''
            };
            Object.entries(fields).forEach(([id, text]) => {
                const field = document.getElementById(id);
                if (field) field.textContent = text;
            });
            const details = document.getElementById('dialogDetails');
            if (details) {
                details.replaceChildren();
                const figure = document.createElement('figure');
                figure.className = 'certificate-lightbox';
                const img = document.createElement('img');
                img.src = link.href;
                img.alt = previewImg.alt;
                img.decoding = 'async';
                figure.append(img);
                const dateText = card.querySelector('.certificate-date')?.textContent;
                const actions = document.createElement('div');
                actions.className = 'certificate-lightbox-footer';
                if (dateText) {
                    const caption = document.createElement('span');
                    caption.textContent = dateText;
                    actions.append(caption);
                }
                const fullLink = document.createElement('a');
                fullLink.className = 'text-link';
                fullLink.href = link.href;
                fullLink.target = '_blank';
                fullLink.rel = 'noopener noreferrer';
                fullLink.textContent = 'Open full image ↗';
                actions.append(fullLink);
                details.append(figure, actions);
            }
            if (typeof dialog.showModal === 'function') dialog.showModal();
            else dialog.setAttribute('open', '');
            dialog.scrollTop = 0;
            document.body.classList.add('dialog-open');
        });
    });
    function closeDialog() {
        if (!dialog?.open) return;
        if (typeof dialog.close === 'function') dialog.close();
        else {
            dialog.removeAttribute('open');
            clearLivePreview();
            document.body.classList.remove('dialog-open');
            dialogTrigger?.focus();
        }
    }
    document.getElementById('dialogClose')?.addEventListener('click', closeDialog);
    document.getElementById('dialogContact')?.addEventListener('click', () => {
        restoreDialogFocus = false;
        closeDialog();
    });
    dialog?.addEventListener('close', () => {
        clearLivePreview();
        document.body.classList.remove('dialog-open');
        if (restoreDialogFocus) dialogTrigger?.focus();
    });
    dialog?.addEventListener('click', (event) => {
        const rect = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) closeDialog();
    });

    const copyButton = document.getElementById('copyEmail');
    const copyStatus = document.getElementById('copyStatus');
    function copyFallback(text) {
        const input = document.createElement('textarea');
        input.value = text;
        input.setAttribute('readonly', '');
        input.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.append(input);
        input.select();
        let copied = false;
        try { copied = document.execCommand('copy'); } catch (_) { /* Show the address for manual copying. */ }
        input.remove();
        copyButton?.focus();
        return copied;
    }
    copyButton?.addEventListener('click', async () => {
        let copied = false;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(EMAIL);
                copied = true;
            }
        } catch (_) { /* Try the local fallback. */ }
        if (!copied) copied = copyFallback(EMAIL);
        if (copyStatus) copyStatus.textContent = copied ? 'Email address copied.' : `Copy this address: ${EMAIL}`;
    });

    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');
    let selectedTopic = '';
    if (contactForm) {
        const formRow = contactForm.querySelector('.form-row');
        const messageField = document.getElementById('message');
        if (formRow && messageField) {
            const topics = document.createElement('fieldset');
            topics.className = 'message-topics';
            const legend = document.createElement('legend');
            legend.className = 'topic-legend';
            legend.textContent = 'What would you like to talk about?';
            const options = document.createElement('div');
            options.className = 'topic-options';
            options.setAttribute('role', 'group');
            options.setAttribute('aria-label', 'Message topic');
            const choices = [
                ['Project idea', 'What would you like to build, and who is it for?'],
                ['Collaboration', 'Tell me about your work and how we could collaborate.'],
                ['Say hello', 'Introduce yourself or share what brought you here.']
            ];
            choices.forEach(([topic, prompt]) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'topic-button';
                button.textContent = topic;
                button.setAttribute('aria-pressed', 'false');
                button.addEventListener('click', () => {
                    selectedTopic = topic;
                    options.querySelectorAll('.topic-button').forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
                    messageField.placeholder = prompt;
                });
                options.append(button);
            });
            topics.append(legend, options);
            contactForm.insertBefore(topics, formRow);
        }
    }
    contactForm?.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!contactForm.reportValidity()) return;
        const name = contactForm.elements.namedItem('name')?.value.trim() || '';
        const email = contactForm.elements.namedItem('email')?.value.trim() || '';
        const body = (contactForm.elements.namedItem('body') || contactForm.elements.namedItem('message'))?.value.trim() || '';
        if (!name || !body) {
            if (formStatus) formStatus.textContent = 'Please enter your name and a message before sending.';
            const missingField = contactForm.elements.namedItem(!name ? 'name' : 'body') || contactForm.elements.namedItem('message');
            missingField?.focus();
            return;
        }
        const subject = `${selectedTopic || 'Portfolio message'} from ${name}`;
        if (FORM_ENDPOINT) {
            const submitButton = contactForm.querySelector('button[type="submit"]');
            if (submitButton) submitButton.disabled = true;
            if (formStatus) formStatus.textContent = 'Sending your message…';
            try {
                const response = await fetch(FORM_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({ name, email, topic: selectedTopic || 'Portfolio message', subject, message: body })
                });
                if (!response.ok) throw new Error('Request failed');
                contactForm.reset();
                selectedTopic = '';
                contactForm.querySelectorAll('.topic-button').forEach((option) => option.setAttribute('aria-pressed', 'false'));
                if (formStatus) formStatus.textContent = 'Message sent. Thanks for reaching out — I’ll get back to you soon.';
            } catch (_) {
                if (formStatus) formStatus.textContent = `Could not send right now. You can email me directly at ${EMAIL}.`;
            } finally {
                if (submitButton) submitButton.disabled = false;
            }
            return;
        }
        const message = `Name: ${name}\nReply to: ${email}\n\n${body}`;
        if (formStatus) formStatus.textContent = 'Opening an email draft. Send it from your email app to deliver your message. If no app opens, use the email address above.';
        window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    });
    const currentYear = document.getElementById('currentYear');
    if (currentYear) currentYear.textContent = String(new Date().getFullYear());

    // The contribution graph is an optional, lazily loaded enhancement.
    const ghSummary = document.getElementById('ghSummary');
    const ghGraph = document.getElementById('ghGraph');
    const ghFallback = document.getElementById('ghFallback');
    const ghYearTabs = document.getElementById('ghYearTabs');
    const ghRetry = document.getElementById('ghRetry');
    const ghHeatmap = document.getElementById('ghHeatmap');
    const ghMonths = document.getElementById('ghMonths');
    const ghDayDetail = document.getElementById('ghDayDetail');
    const dateFormatter = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    let loadingGithub = false;
    let loadedGithub = false;
    function validContribution(entry) {
        if (!entry || typeof entry.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) return false;
        const timestamp = Date.parse(`${entry.date}T00:00:00Z`);
        if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== entry.date) return false;
        const year = Number(entry.date.slice(0, 4));
        return year >= 2008 && year <= new Date().getFullYear() && Number.isSafeInteger(entry.count) && entry.count >= 0 && Number.isInteger(entry.level) && entry.level >= 0 && entry.level <= 4;
    }
    function renderContributions(entries) {
        const byDate = new Map(entries.map((entry) => [entry.date, entry]));
        const years = [...new Set(entries.map((entry) => entry.date.slice(0, 4)))].sort((a, b) => Number(b) - Number(a));
        ghYearTabs.replaceChildren();
        function renderYear(year) {
            const yearEntries = [...byDate.values()].filter((entry) => entry.date.startsWith(year));
            const total = yearEntries.reduce((sum, entry) => sum + entry.count, 0);
            ghSummary.textContent = `${total.toLocaleString()} contribution${total === 1 ? '' : 's'} in ${year}`;
            ghYearTabs.querySelectorAll('button').forEach((button) => {
                const active = button.dataset.year === year;
                button.classList.toggle('active', active);
                button.setAttribute('aria-pressed', String(active));
            });
            ghHeatmap.replaceChildren();
            ghMonths.replaceChildren();
            if (ghDayDetail) ghDayDetail.textContent = 'Select a day to see its contributions. Use arrow keys to explore.';
            const first = new Date(Date.UTC(Number(year), 0, 1));
            const last = new Date(Date.UTC(Number(year), 11, 31));
            const cursor = new Date(first);
            cursor.setUTCDate(cursor.getUTCDate() - cursor.getUTCDay());
            const end = new Date(last);
            end.setUTCDate(end.getUTCDate() + 6 - end.getUTCDay());
            const calendarWeeks = Math.round(((end.getTime() - cursor.getTime()) / 86400000 + 1) / 7);
            ghMonths.style.gridTemplateColumns = `repeat(${calendarWeeks}, minmax(9px, 1fr))`;
            const cells = [];
            let activeCell = 0;
            let column = -1;
            function describeCell(cell) {
                if (ghDayDetail) ghDayDetail.textContent = cell.getAttribute('aria-label');
            }
            function selectCell(cell) {
                if (cells[activeCell]) cells[activeCell].tabIndex = -1;
                activeCell = cells.indexOf(cell);
                cell.tabIndex = 0;
                describeCell(cell);
            }
            while (cursor <= end) {
                if (cursor.getUTCDay() === 0) column++;
                const date = cursor.toISOString().slice(0, 10);
                const inYear = cursor.getUTCFullYear() === Number(year);
                const entry = inYear ? byDate.get(date) : undefined;
                if (inYear && cursor.getUTCDate() === 1) {
                    const label = document.createElement('span');
                    label.textContent = cursor.toLocaleDateString('en', { month: 'short', timeZone: 'UTC' });
                    label.style.gridColumn = String(column + 1);
                    ghMonths.append(label);
                }
                const cell = document.createElement(entry ? 'button' : 'span');
                cell.className = entry ? 'heatmap-cell' : 'heatmap-cell is-empty';
                if (entry) {
                    cell.type = 'button';
                    cell.dataset.level = String(entry.level);
                    cell.dataset.date = date;
                    const text = `${entry.count.toLocaleString()} contribution${entry.count === 1 ? '' : 's'} on ${dateFormatter.format(cursor)}`;
                    cell.setAttribute('aria-label', text);
                    cell.title = text;
                    cell.tabIndex = cells.length === 0 ? 0 : -1;
                    cells.push(cell);
                    cell.addEventListener('focus', () => selectCell(cell));
                    cell.addEventListener('click', () => selectCell(cell));
                    cell.addEventListener('pointerenter', () => describeCell(cell));
                    cell.addEventListener('keydown', (event) => {
                        const offsets = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
                        let next = activeCell;
                        if (event.key in offsets) next += offsets[event.key];
                        else if (event.key === 'Home') next = 0;
                        else if (event.key === 'End') next = cells.length - 1;
                        else return;
                        event.preventDefault();
                        next = Math.max(0, Math.min(cells.length - 1, next));
                        cells[next].focus({ preventScroll: true });
                        cells[next].scrollIntoView({ block: 'nearest', inline: 'nearest' });
                    });
                } else {
                    cell.setAttribute('aria-hidden', 'true');
                    if (inYear) cell.title = `No data available for ${dateFormatter.format(cursor)}`;
                }
                ghHeatmap.append(cell);
                cursor.setUTCDate(cursor.getUTCDate() + 1);
            }
        }
        years.forEach((year) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'year-tab';
            button.dataset.year = year;
            button.textContent = year;
            button.setAttribute('aria-controls', 'ghHeatmap');
            button.addEventListener('click', () => renderYear(year));
            ghYearTabs.append(button);
        });
        renderYear(years[0]);
    }
    async function loadGithub() {
        if (loadingGithub || loadedGithub || !ghSummary || !ghGraph || !ghYearTabs || !ghHeatmap || !ghMonths) return;
        loadingGithub = true;
        ghSummary.textContent = 'Loading public GitHub activity...';
        ghSummary.setAttribute('aria-busy', 'true');
        ghGraph.hidden = true;
        if (ghFallback) ghFallback.hidden = true;
        if (ghRetry) ghRetry.disabled = true;
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 10000);
        try {
            const response = await fetch('https://github-contributions-api.jogruber.de/v4/iandolorito?y=all', { signal: controller.signal });
            if (!response.ok) throw new Error('Could not load contributions');
            const data = await response.json();
            if (!data || !Array.isArray(data.contributions) || data.contributions.length > 30000) throw new Error('Invalid contribution data');
            const entries = data.contributions.filter(validContribution);
            if (!entries.length) throw new Error('No contribution data available');
            renderContributions(entries);
            ghGraph.hidden = false;
            loadedGithub = true;
        } catch (_) {
            ghSummary.textContent = 'Live activity is unavailable right now.';
            if (ghFallback) ghFallback.hidden = false;
        } finally {
            clearTimeout(timeout);
            loadingGithub = false;
            ghSummary.removeAttribute('aria-busy');
            if (ghRetry) ghRetry.disabled = false;
        }
    }
    ghRetry?.addEventListener('click', loadGithub);
    if (ghSummary) {
        const section = ghSummary.closest('section') || ghSummary;
        if ('IntersectionObserver' in window) {
            const githubObserver = new IntersectionObserver((entries, observer) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    observer.disconnect();
                    loadGithub();
                }
            }, { rootMargin: '240px' });
            githubObserver.observe(section);
        } else loadGithub();
    }
    // Interactive portrait card deck (click, swipe, keyboard, and 3D tilt).
    const portraitDeck = document.getElementById('portraitDeck');
    const portraitSwitch = document.getElementById('portraitSwitch');
    const photoCaption = document.getElementById('photoCaption');
    if (portraitDeck) {
        const cards = [...portraitDeck.querySelectorAll('.portrait-card')];
        const dots = [...document.querySelectorAll('.portrait-dots i')];
        let activeCardIndex = 0;
        let swapLocked = false;
        function resetCardTilt(card) {
            card.classList.remove('is-tilting');
            card.style.removeProperty('--rx');
            card.style.removeProperty('--ry');
            card.style.removeProperty('--gx');
            card.style.removeProperty('--gy');
        }
        function cyclePortrait() {
            if (cards.length < 2 || swapLocked) return;
            swapLocked = true;
            const current = cards[activeCardIndex];
            activeCardIndex = (activeCardIndex + 1) % cards.length;
            const next = cards[activeCardIndex];
            resetCardTilt(current);
            current.classList.remove('is-front');
            current.classList.add('is-back');
            if (!themeMotion.matches) current.classList.add('is-swapping');
            next.classList.remove('is-back', 'is-swapping');
            next.classList.add('is-front');
            dots.forEach((dot, i) => dot.classList.toggle('is-active', i === activeCardIndex));
            if (photoCaption && next.dataset.caption) photoCaption.textContent = next.dataset.caption;
            window.setTimeout(() => {
                current.classList.remove('is-swapping');
                swapLocked = false;
            }, themeMotion.matches ? 40 : 460);
        }
        portraitDeck.addEventListener('click', cyclePortrait);
        portraitSwitch?.addEventListener('click', cyclePortrait);
        portraitDeck.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                event.preventDefault();
                cyclePortrait();
            }
        });
        let touchStartX = null;
        portraitDeck.addEventListener('touchstart', (event) => {
            touchStartX = event.touches[0]?.clientX ?? null;
        }, { passive: true });
        portraitDeck.addEventListener('touchend', (event) => {
            if (touchStartX === null) return;
            const deltaX = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
            touchStartX = null;
            if (Math.abs(deltaX) > 36) cyclePortrait();
        }, { passive: true });
        portraitDeck.addEventListener('pointermove', (event) => {
            if (event.pointerType !== 'mouse' || themeMotion.matches || swapLocked) return;
            const front = cards[activeCardIndex];
            const rect = portraitDeck.getBoundingClientRect();
            const px = (event.clientX - rect.left) / rect.width;
            const py = (event.clientY - rect.top) / rect.height;
            front.classList.add('is-tilting');
            front.style.setProperty('--rx', `${((0.5 - py) * 10).toFixed(2)}deg`);
            front.style.setProperty('--ry', `${((px - 0.5) * 10).toFixed(2)}deg`);
            front.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
            front.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
        });
        portraitDeck.addEventListener('pointerleave', () => resetCardTilt(cards[activeCardIndex]));
    }

    // Interactive cursor-tracking spotlight on cards.
    document.querySelectorAll('.project, .certificate-card, .journey, .education-current').forEach((card) => {
        card.addEventListener('pointermove', (event) => {
            if (event.pointerType !== 'mouse') return;
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
            card.style.setProperty('--my', `${event.clientY - rect.top}px`);
        });
    });

    // Reading progress bar along the sticky header.
    const scrollProgress = document.getElementById('scrollProgress');
    if (scrollProgress) {
        let progressQueued = false;
        function updateScrollProgress() {
            progressQueued = false;
            const scrollable = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
            scrollProgress.style.setProperty('--scroll-progress', ratio.toFixed(4));
        }
        window.addEventListener('scroll', () => {
            if (!progressQueued) {
                progressQueued = true;
                requestAnimationFrame(updateScrollProgress);
            }
        }, { passive: true });
        updateScrollProgress();
    }

    // Floating bottom-right visitor counter (persisted via CounterAPI with local fallback).
    const visitorCountEl = document.getElementById('visitorCount');
    if (visitorCountEl) {
        function animateVisitorCount(target) {
            const safeTarget = Math.max(1, Math.floor(Number(target) || 1));
            if (themeMotion.matches) {
                visitorCountEl.textContent = safeTarget.toLocaleString();
                return;
            }
            const duration = 650;
            const start = performance.now();
            const from = Math.max(0, safeTarget - Math.min(safeTarget, 24));
            function step(now) {
                const t = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - t, 3);
                const current = Math.round(from + (safeTarget - from) * eased);
                visitorCountEl.textContent = current.toLocaleString();
                if (t < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
        }
        async function loadVisitorCount() {
            const countedKey = 'ian-portfolio-unique-counted';
            const localKey = 'ian-portfolio-local-visits';
            let alreadyCounted = false;
            try { alreadyCounted = localStorage.getItem(countedKey) === '1'; } catch (_) {}
            const endpoint = alreadyCounted
                ? 'https://api.counterapi.dev/v1/iandolorito-portfolio/visits'
                : 'https://api.counterapi.dev/v1/iandolorito-portfolio/visits/up';
            const controller = new AbortController();
            const timeout = window.setTimeout(() => controller.abort(), 6000);
            try {
                const response = await fetch(endpoint, { signal: controller.signal });
                if (!response.ok) throw new Error('Counter API error');
                const data = await response.json();
                const count = Number(data?.count);
                if (!Number.isFinite(count) || count < 0) throw new Error('Invalid count');
                try {
                    localStorage.setItem(countedKey, '1');
                    localStorage.setItem(localKey, String(count));
                } catch (_) {}
                animateVisitorCount(count);
            } catch (_) {
                let fallbackCount = 1;
                try {
                    const stored = Number(localStorage.getItem(localKey)) || 0;
                    fallbackCount = alreadyCounted ? Math.max(1, stored) : stored + 1;
                    localStorage.setItem(countedKey, '1');
                    localStorage.setItem(localKey, String(fallbackCount));
                } catch (_) {}
                animateVisitorCount(fallbackCount);
            } finally {
                clearTimeout(timeout);
            }
        }
        loadVisitorCount();
    }

    // Staggered scroll-reveal animations. Content stays visible if observers or motion are disabled.
    if ('IntersectionObserver' in window && !themeMotion.matches) {
        const revealTargets = [...document.querySelectorAll('.section-heading, .project, .toolkit-intro, .skill-group, .about-copy, .journey, .education-layout, .certificate-card, .github-panel, .contact-layout')];
        revealTargets.forEach((element) => {
            element.classList.add('reveal-target');
            const siblings = element.parentElement ? [...element.parentElement.children].filter((child) => child.matches('.project, .certificate-card, .skill-group')) : [];
            const siblingIndex = siblings.indexOf(element);
            if (siblingIndex > 0) element.style.setProperty('--stagger', `${Math.min(siblingIndex * 75, 240)}ms`);
        });
        const reveal = new IntersectionObserver((entries, observer) => {
            for (const { target, isIntersecting } of entries) {
                if (!isIntersecting) continue;
                observer.unobserve(target);
                target.classList.add('reveal');
            }
        }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
        revealTargets.forEach((element) => reveal.observe(element));
    }
})();
