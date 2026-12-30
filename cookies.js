(function () {
    var KEY = 'cookie-consent';
    var GTM_ID = 'GTM-M32KDZHL';
    var banner = document.getElementById('cookie-banner');
    var root = banner.getAttribute('data-root') || '';
    var cgu = '<a href="' + root + 'cgu.html">CGU</a>';

    banner.innerHTML =
        '<div id="cookie-main">' +
            '<p>Nous utilisons Google Analytics (facultatif) pour mesurer l\'audience du site. ' +
            'En faisant un choix, vous acceptez nos ' + cgu + ' (obligatoire). ' +
            '<a href="' + root + 'politique-confidentialite.html">En savoir plus</a></p>' +
            '<div class="cookie-buttons">' +
                '<button type="button" data-action="accept">Tout accepter</button>' +
                '<button type="button" data-action="refuse">Refuser les cookies optionnels</button>' +
                '<button type="button" data-action="prefs">Gérer mes préférences</button>' +
            '</div>' +
        '</div>' +
        '<div id="cookie-prefs" hidden>' +
            '<p><strong>Mes préférences</strong></p>' +
            '<label class="cookie-option"><input type="checkbox" checked disabled>' +
                '<span><strong>Acceptation des ' + cgu + '</strong> (obligatoire)<br>Nécessaire pour utiliser le site.</span></label>' +
            '<label class="cookie-option"><input type="checkbox" id="cookie-analytics">' +
                '<span><strong>Google Analytics</strong> (optionnel)<br>Mesure de la fréquentation du site.</span></label>' +
            '<div class="cookie-buttons">' +
                '<button type="button" data-action="back">Retour</button>' +
                '<button type="button" data-action="save">Enregistrer mes choix</button>' +
            '</div>' +
        '</div>';

    var main = banner.querySelector('#cookie-main');
    var prefs = banner.querySelector('#cookie-prefs');
    var analytics = banner.querySelector('#cookie-analytics');

    function loadGTM() {
        if (window.gtmLoaded) return;
        window.gtmLoaded = true;
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
        var s = document.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
        document.head.appendChild(s);
    }

    function read() {
        try { return localStorage.getItem(KEY); } catch (e) { return null; }
    }

    // Supprime les cookies Google Analytics (_ga, _ga_XXXX, _gid...)
    function clearAnalyticsCookies() {
        var host = location.hostname;
        document.cookie.split(';').forEach(function (c) {
            var name = c.split('=')[0].trim();
            if (!/^_g(a|id|at)/.test(name)) return;
            var base = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
            document.cookie = base;
            document.cookie = base + '; domain=' + host;
            document.cookie = base + '; domain=.' + host;
        });
    }

    function save(value) {
        try { localStorage.setItem(KEY, value); } catch (e) {}
        banner.hidden = true;
        if (value === 'accepted') {
            loadGTM();
        } else {
            clearAnalyticsCookies();
            // Recharge pour arrêter un suivi déjà lancé
            if (window.gtmLoaded) location.reload();
        }
    }

    function show(showPrefs) {
        analytics.checked = read() === 'accepted';
        main.hidden = showPrefs;
        prefs.hidden = !showPrefs;
        banner.hidden = false;
    }

    banner.addEventListener('click', function (e) {
        var action = e.target.getAttribute('data-action');
        if (action === 'accept') save('accepted');
        if (action === 'refuse') save('refused');
        if (action === 'prefs') show(true);
        if (action === 'back') show(false);
        if (action === 'save') save(analytics.checked ? 'accepted' : 'refused');
    });

    var saved = read();
    if (saved === 'accepted') {
        loadGTM();
    } else if (saved !== 'refused') {
        show(false);
    }

    // Lien du footer (ou adresse en #cookies) : ouvre les préférences
    var manage = document.getElementById('cookie-manage');
    if (manage) {
        manage.addEventListener('click', function (e) {
            e.preventDefault();
            show(true);
        });
    }
    if (location.hash === '#cookies') show(true);
})();
