// Retail UPC Finder - Listing Pages
// Walmart, Target, Best Buy, Costco, Home Depot, Lowe's,
// Frontier Co-op, and Amazon.
//
// Best Buy stores URLs, not DOM tile references.
// Walmart re-finds virtualized tiles after UPC extraction.

(function () {

    /*
     * -----------------------------------------
     * PREVENT DUPLICATE LOAD
     * -----------------------------------------
     */

    if (window.retailUPCListingLoaded) {
        return;
    }


    /*
     * -----------------------------------------
     * AMAZON TAG
     * -----------------------------------------
     */

    const AMAZON_TAG = "";


    /*
     * -----------------------------------------
     * SITE
     * -----------------------------------------
     */

    function getSite() {

        const host =
            location.hostname.toLowerCase();

        if (host.includes("amazon"))
            return "amazon";

        if (host.includes("walmart"))
            return "walmart";

        if (host.includes("target"))
            return "target";

        if (host.includes("bestbuy"))
            return "bestbuy";

        if (host.includes("costco"))
            return "costco";

        if (host.includes("homedepot"))
            return "homedepot";

        if (host.includes("lowes"))
            return "lowes";

        if (host.includes("frontiercoop"))
            return "frontiercoop";

        return null;
    }


    const SITE =
        getSite();


    if (!SITE) {
        return;
    }


    window.retailUPCListingLoaded = true;


    function isStillOnCorrectSite() {

        return getSite() === SITE;
    }


    /*
     * -----------------------------------------
     * CONFIG
     * -----------------------------------------
     */

    const CONFIG = {

        amazon: {
            links:
                'a[href*="/dp/"], a[href*="/gp/product/"], a[href*="/sspa/click"]',

            title:
                '[data-cy="title-recipe"], h2 a, h2'
        },

        walmart: {
            links:
                'a[href*="/ip/"]',

            title:
                '[data-automation-id="product-title"]'
        },

        target: {
            links:
                'a[href*="/p/"]',

            title:
                '[data-test="product-title"]'
        },

        bestbuy: {
            links:
                'a[href*="/product/"]',

            title:
                '.product-title'
        },

        costco: {
            links:
                'a[href*=".product."]',

            title:
                '[data-testid^="Text_ProductTile_"][data-testid$="_title"]'
        },

        homedepot: {
            links:
                'a[href*="/p/"], a[href*="/pep/"]',

            title:
                'a[href*="/p/"], a[href*="/pep/"]'
        },

        lowes: {
            links:
                'a[href*="/pd/"]',

            title:
                '[data-selector="splp-prd-ttl"]'
        },

        frontiercoop: {
            links:
                'a[href*="/products/"]',

            title:
                '[data-testid="product-name"], .product-item-link, .product-name'
        }
    };


    /*
     * -----------------------------------------
     * CONCURRENCY
     * -----------------------------------------
     */

    const SCAN_CONCURRENCY =
        SITE === "amazon" ? 3 :
        SITE === "walmart" ? 6 :
        SITE === "bestbuy" ? 4 :
        SITE === "homedepot" ? 3 :
        5;


    /*
     * -----------------------------------------
     * QUEUE / CACHE
     * -----------------------------------------
     */

    const queuedURLs =
        new Set();

    const queue =
        [];
    const failedRetryCount =
    new Map();

const MAX_FAILED_RETRIES =
    3;

    let active =
        0;

    const cache =
        new Map();

   const MAX_CACHE =
    SITE === "amazon"
        ? 75
        : 200;


    function setCache(url, value) {

        if (
            cache.size >=
            MAX_CACHE
        ) {

            const first =
                cache.keys().next().value;

            if (first) {
                cache.delete(first);
            }
        }

        cache.set(
            url,
            value
        );
    }


    /*
     * -----------------------------------------
     * RESOLVE HREF
     * -----------------------------------------
     */

    function resolveHref(a) {

        if (!isStillOnCorrectSite()) {
            return null;
        }

        try {

            if (!a) {
                return null;
            }

            let url =
                new URL(
                    a.href,
                    location.origin
                );


            /*
             * Walmart sponsored tracking links
             */

            if (
                SITE === "walmart" &&
                url.pathname.includes("/sp/track")
            ) {

                const rd =
                    url.searchParams.get("rd");

                if (rd) {

                    try {

                        url =
                            new URL(
                                rd,
                                location.origin
                            );

                    } catch {

                        return null;
                    }
                }
            }


            /*
             * Amazon sponsored-product links
             */

            if (
                SITE === "amazon" &&
                url.pathname.includes("/sspa/click")
            ) {

                const embedded =
                    url.searchParams.get("url");

                if (embedded) {

                    try {

                        url =
                            new URL(
                                embedded,
                                location.origin
                            );

                    } catch {

                        return null;
                    }
                }
            }


            /*
             * Never allow an external domain.
             */

            if (
                url.hostname !==
                location.hostname
            ) {

                return null;
            }


            /*
             * Walmart URL normalization.
             */

            if (
                SITE === "walmart"
            ) {

                const match =
                    url.pathname.match(
                        /\/ip\/[^/]+\/(\d+)/i
                    );

                if (match) {

                    const productId =
                        match[1];

                    const name =
                        url.pathname
                            .split("/ip/")[1]
                            .split("/")[0];

                    return (
                        location.origin +
                        "/ip/" +
                        name +
                        "/" +
                        productId
                    );
                }
            }


            return url.href;

        } catch {

            return null;
        }
    }


    /*
     * -----------------------------------------
     * PRODUCT URL
     * -----------------------------------------
     */

    function isProductURL(url) {

        if (!url) {
            return false;
        }


        if (SITE === "amazon") {

            return /\/(?:dp|gp\/product)\/[A-Z0-9]{10}/i.test(
                url
            );
        }


        if (SITE === "walmart") {

            return /\/ip\/[^/?#]+\/\d+/i.test(
                url
            );
        }


        if (SITE === "target") {

            return /\/p\/[^?#]+/i.test(
                url
            );
        }


        if (SITE === "bestbuy") {

            return /\/product\/[^/?#]+\/[^/?#]+/i.test(
                url
            );
        }


        if (SITE === "costco") {

            return /\/[^/?#]+\.product\.\d+\.html/i.test(
                url
            );
        }


        if (SITE === "homedepot") {

            return /\/(?:p|pep)\/[^/?#]+\/\d+/i.test(
                url
            );
        }


        if (SITE === "lowes") {

            return /\/pd\/[^/?#]+\/\d+/i.test(
                url
            );
        }


        if (SITE === "frontiercoop") {

            return /\/products\/[^/?#]+/i.test(
                url
            );
        }


        return false;
    }


    /*
     * -----------------------------------------
     * WAIT FOR RetailUPC
     * -----------------------------------------
     *
     * upc.js may load after this content script.
     * Never assume window.RetailUPC exists immediately.
     */

    async function getRetailUPC() {

        for (
            let attempt = 0;
            attempt < 30;
            attempt++
        ) {

            if (
                window.RetailUPC
            ) {

                return window.RetailUPC;
            }


            await new Promise(
                resolve =>
                    setTimeout(
                        resolve,
                        250
                    )
            );
        }


        return null;
    }


    /*
     * -----------------------------------------
     * BEST BUY URLS
     * -----------------------------------------
     */

    function getBestBuyURLs() {

        const found =
            new Set();

        const links =
            document.querySelectorAll(
                'a[href*="/product/"]'
            );


        for (
            const a of links
        ) {

            const href =
                resolveHref(a);


            if (
                !href ||
                !/\/product\/.*\/sku\/\d+/i.test(
                    href
                )
            ) {

                continue;
            }


            found.add(
                href
            );
        }


        return Array.from(
            found
        );
    }


    /*
     * -----------------------------------------
     * FIND BEST BUY TILE
     * -----------------------------------------
     */

    function findBestBuyTile(url) {

        const match =
            String(url).match(
                /\/product\/.*\/sku\/(\d+)/i
            );


        if (!match) {
            return null;
        }


        const wantedSKU =
            match[1];


        const links =
            document.querySelectorAll(
                'a[href*="/product/"]'
            );


        for (
            const a of links
        ) {

            const href =
                resolveHref(a);


            if (!href) {
                continue;
            }


            const currentMatch =
                String(href).match(
                    /\/product\/.*\/sku\/(\d+)/i
                );


            if (
                !currentMatch ||
                currentMatch[1] !== wantedSKU
            ) {

                continue;
            }


            let tile =
                a.closest(
                    ".sku-block"
                );


            if (!tile) {

                tile =
                    a.closest(
                        '[data-testid*="product"]'
                    );
            }


            if (!tile) {

                tile =
                    a.closest(
                        '[class*="sku-block"]'
                    );
            }


            if (!tile) {

                tile =
                    a.closest(
                        '[class*="product"]'
                    );
            }


            if (!tile) {

                tile =
                    a.closest(
                        "li"
                    );
            }


            if (!tile) {

                tile =
                    a.parentElement;
            }


            if (tile) {
                return tile;
            }
        }


        return null;
    }


    /*
     * -----------------------------------------
     * FIND WALMART TILE
     * -----------------------------------------
     */

    function findWalmartTile(url) {

        if (!url) {
            return null;
        }


        const wanted =
            String(url).match(
                /\/ip\/[^/?#]+\/(\d+)/i
            );


        if (!wanted) {
            return null;
        }


        const wantedID =
            wanted[1];


        const links =
            document.querySelectorAll(
                'a[href*="/ip/"], a[href*="/sp/track"]'
            );


        for (
            const a of links
        ) {

            const href =
                resolveHref(a);


            if (!href) {
                continue;
            }


            const match =
                String(href).match(
                    /\/ip\/[^/?#]+\/(\d+)/i
                );


            if (
                !match ||
                match[1] !== wantedID
            ) {

                continue;
            }


            let tile =
                null;


            tile =
                a.closest(
                    '[data-test-id="gpt-main"]'
                );


            if (!tile) {

                tile =
                    a.closest(
                        '[data-testid="product-tile"]'
                    );
            }


            if (!tile) {

                tile =
                    a.closest(
                        '[data-automation-id="product"]'
                    );
            }


            if (!tile) {

                tile =
                    a.closest(
                        '[data-automation-id="product-tile"]'
                    );
            }


            if (!tile) {

                tile =
                    a.closest(
                        '[data-testid*="product"]'
                    );
            }


            if (!tile) {

                tile =
                    a.closest(
                        '[role="group"]'
                    );
            }


            if (!tile) {

                tile =
                    a.closest(
                        "li"
                    );
            }


            if (tile) {
                return tile;
            }
        }


        return null;
    }


    /*
     * -----------------------------------------
     * GET TILES
     * -----------------------------------------
     */

    function getTiles() {

        /*
         * -----------------------------------------
         * AMAZON
         * -----------------------------------------
         */
/*
 * -----------------------------------------
 * AMAZON
 * MEMORY-EFFICIENT TILE SCAN
 * -----------------------------------------
 */

if (SITE === "amazon") {

    if (
        isProductURL(location.href)
    ) {
        return [];
    }

    const found = [];
    const seen = new Set();

    const cards =
        document.querySelectorAll(
            '[data-component-type="s-search-result"][data-asin]'
        );


    for (
        const tile of cards
    ) {

        const asin =
            (
                tile.getAttribute(
                    "data-asin"
                ) || ""
            )
                .trim()
                .toUpperCase();


        if (
            !/^[A-Z0-9]{10}$/.test(asin)
        ) {
            continue;
        }


        if (
            seen.has(asin)
        ) {
            continue;
        }


        seen.add(asin);


        /*
         * Find the actual product link.
         * Do not scan the whole document.
         */

        const productLink =
            tile.querySelector(
                'a[href*="/dp/"], ' +
                'a[href*="/gp/product/"], ' +
                'a[href*="/sspa/click"]'
            );


        let href =
            null;


        if (productLink) {

            href =
                resolveHref(
                    productLink
                );
        }


        /*
         * Canonical Amazon URL.
         */

        if (!href) {

            href =
                `https://${location.hostname}/dp/${asin}`;
        }


        if (
            !isProductURL(href)
        ) {

            href =
                `https://${location.hostname}/dp/${asin}`;
        }


        found.push([
            href,
            tile
        ]);
    }


    return found;
}
       

        /*
         * -----------------------------------------
         * FRONTIER CO-OP
         * -----------------------------------------
         */

        if (SITE === "frontiercoop") {

            const found =
                new Map();


            const links =
                document.querySelectorAll(
                    'a[href*="/products/"]'
                );


            links.forEach(
                a => {

                    const href =
                        resolveHref(a);


                    if (
                        !href ||
                        !isProductURL(href)
                    ) {

                        return;
                    }


                    const tile =
                        a.closest(
                            '[class*="product-item"]'
                        ) ||
                        a.closest(
                            '[class*="product-card"]'
                        ) ||
                        a.closest(
                            'li[class*="product"]'
                        ) ||
                        a.closest(
                            'article[class*="product"]'
                        );


                    if (!tile) {
                        return;
                    }


                    if (
                        !found.has(
                            href
                        )
                    ) {

                        found.set(
                            href,
                            tile
                        );
                    }
                }
            );


            return Array.from(
                found.entries()
            );
        }


        /*
         * -----------------------------------------
         * BEST BUY
         * -----------------------------------------
         */

        if (SITE === "bestbuy") {

            const found =
                new Map();


            const links =
                document.querySelectorAll(
                    'a[href*="/product/"]'
                );


            links.forEach(
                a => {

                    const href =
                        resolveHref(a);


                    if (
                        !href ||
                        !/\/product\//i.test(
                            href
                        )
                    ) {

                        return;
                    }


                    const tile =
                        a.closest(
                            ".sku-block"
                        ) ||
                        a.closest(
                            '[data-testid*="product"]'
                        ) ||
                        a.closest(
                            '[class*="sku-block"]'
                        ) ||
                        a.closest(
                            '[class*="product"]'
                        ) ||
                        a.closest(
                            "li"
                        );


                    if (!tile) {
                        return;
                    }


                    if (
                        !found.has(
                            href
                        )
                    ) {

                        found.set(
                            href,
                            tile
                        );
                    }
                }
            );


            return Array.from(
                found.entries()
            );
        }


        /*
         * -----------------------------------------
         * TARGET
         * -----------------------------------------
         */

        if (SITE === "target") {

            const found =
                new Map();


            const links =
                document.querySelectorAll(
                    'a[href*="/p/"]'
                );


            links.forEach(
                a => {

                    const href =
                        resolveHref(a);


                    if (
                        !href ||
                        !/\/p\/[^?#]+/i.test(
                            href
                        )
                    ) {

                        return;
                    }


                   const tile =
    a.closest(
        '[data-test="@web/site-top-of-funnel/ProductCardWrapper"]'
    ) ||
    a.closest(
        '[data-test="@web/ProductCard/ProductCardVariantDefaultWrapper"]'
    ) ||
    a.closest(
        '[data-test="@web/ProductCard/ProductCardVariantDefault"]'
    ) ||
    a.closest(
        '[data-test*="ProductCard"]'
    ) ||
    a.closest(
        'li'
    ) ||
    a.parentElement;

if (!tile)
    return;


                    if (
                        !found.has(
                            href
                        )
                    ) {

                        found.set(
                            href,
                            tile
                        );
                    }
                }
            );


            return Array.from(
                found.entries()
            );
        }


        /*
         * -----------------------------------------
         * WALMART
         * -----------------------------------------
         */

        if (SITE === "walmart") {

            const found =
                new Map();


            const links =
                document.querySelectorAll(
                    'a[href*="/ip/"], a[href*="/sp/track"]'
                );


            links.forEach(
                a => {

                    const href =
                        resolveHref(a);


                    if (
                        !href ||
                        !isProductURL(href)
                    ) {

                        return;
                    }


                    const tile =
                        findWalmartTile(
                            href
                        );


                    if (!tile) {
                        return;
                    }


                    if (
                        !found.has(
                            href
                        )
                    ) {

                        found.set(
                            href,
                            tile
                        );
                    }
                }
            );


            return Array.from(
                found.entries()
            );
        }


        /*
         * -----------------------------------------
         * COSTCO
         * -----------------------------------------
         */

        if (SITE === "costco") {

            if (
                isProductURL(
                    location.href
                )
            ) {

                return [];
            }


            const found =
                new Map();


            const links =
                document.querySelectorAll(
                    'a[href*=".product."]'
                );


            links.forEach(
                a => {

                    const href =
                        resolveHref(a);


                    if (
                        !href ||
                        !isProductURL(href)
                    ) {

                        return;
                    }


                    const tile =
                        a.closest(
                            '[data-testid^="ProductTile_"]'
                        ) ||
                        a.closest(
                            '[data-testid*="ProductTile"]'
                        ) ||
                        a.closest(
                            '[class*="ProductTile"]'
                        );


                    if (!tile) {
                        return;
                    }


                    if (
                        !found.has(
                            href
                        )
                    ) {

                        found.set(
                            href,
                            tile
                        );
                    }
                }
            );


            return Array.from(
                found.entries()
            );
        }


        /*
         * -----------------------------------------
         * HOME DEPOT
         * -----------------------------------------
         */

        if (SITE === "homedepot") {

            const found =
                new Map();


            const links =
                document.querySelectorAll(
                    'a[href*="/p/"], a[href*="/pep/"]'
                );


            links.forEach(
                a => {

                    const href =
                        resolveHref(a);


                    if (
                        !href ||
                        !isProductURL(href)
                    ) {

                        return;
                    }


                    const tile =
                        a.closest(
                            '[data-testid="product-pod"]'
                        ) ||
                        a.closest(
                            '[data-testid*="product-pod"]'
                        ) ||
                        a.closest(
                            '[class*="product-pod"]'
                        ) ||
                        a.closest(
                            '[class*="ProductPod"]'
                        ) ||
                        a.closest(
                            '[data-testid*="product"]'
                        ) ||
                        a.closest(
                            "li"
                        );


                    if (!tile) {
                        return;
                    }


                    if (
                        !found.has(
                            href
                        )
                    ) {

                        found.set(
                            href,
                            tile
                        );
                    }
                }
            );


            return Array.from(
                found.entries()
            );
        }


        /*
         * -----------------------------------------
         * LOWE'S
         * -----------------------------------------
         */

        if (SITE === "lowes") {

            const found =
                new Map();


            const links =
                document.querySelectorAll(
                    'a[href*="/pd/"]'
                );


            links.forEach(
                a => {

                    const href =
                        resolveHref(a);


                    if (
                        !href ||
                        !isProductURL(href)
                    ) {

                        return;
                    }


                    const tile =
                        a.closest(
                            '[data-selector="prd-description-zone"]'
                        ) ||
                        a.closest(
                            '[data-selector*="prd-"]'
                        ) ||
                        a.closest(
                            '[data-testid*="product"]'
                        ) ||
                        a.closest(
                            "li"
                        );


                    if (!tile) {
                        return;
                    }


                    if (
                        !found.has(
                            href
                        )
                    ) {

                        found.set(
                            href,
                            tile
                        );
                    }
                }
            );


            return Array.from(
                found.entries()
            );
        }


        return [];
    }


    /*
     * -----------------------------------------
     * FETCH UPC
     * -----------------------------------------
     */

    async function fetchUPC(
        url,
        isRetry
    ) {

        if (
            !isStillOnCorrectSite()
        ) {

            return null;
        }


        let parsedURL;


        try {

            parsedURL =
                new URL(
                    url,
                    location.href
                );

        } catch {

            return null;
        }


        if (
            parsedURL.hostname !==
            location.hostname
        ) {

            return null;
        }


        /*
         * Capture listing URL.
         */

        const pageUrlAtStart =
            location.href;


        /*
         * Amazon:
         * Always normalize to canonical /dp/ URL.
         */

        if (
            SITE === "amazon"
        ) {

            const asinMatch =
                url.match(
                    /\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i
                );


            if (asinMatch) {

                url =
                    `https://${location.hostname}/dp/${asinMatch[1].toUpperCase()}`;
            }
        }


        /*
         * Only use cached POSITIVE results.
         */

        if (
            cache.has(
                url
            )
        ) {

            const cached =
                cache.get(
                    url
                );


            if (cached) {
                return cached;
            }
        }


        /*
         * Wait for RetailUPC.
         */

        const RetailUPC =
            await getRetailUPC();


        if (!RetailUPC) {
            return null;
        }


        /*
         * -----------------------------------------
         * HOME DEPOT THROTTLE
         * -----------------------------------------
         */

        if (
            SITE === "homedepot"
        ) {

            await new Promise(
                resolve =>
                    setTimeout(
                        resolve,
                        150
                    )
            );
        }


        /*
         * -----------------------------------------
         * AMAZON THROTTLE
         * -----------------------------------------
         */

        if (
            SITE === "amazon"
        ) {

            await new Promise(
                resolve =>
                    setTimeout(
                        resolve,
                        150 +
                        Math.floor(
                            Math.random() * 200
                        )
                    )
            );
        }


        /*
         * -----------------------------------------
         * FETCH TIMEOUT
         * -----------------------------------------
         */

        const controller =
            new AbortController();


        const timeout =
            SITE === "amazon"
                ? 8000
                : 15000;


        const timeoutId =
            setTimeout(
                function () {

                    try {
                        controller.abort();
                    } catch {
                        // Silent.
                    }

                },
                timeout
            );


        try {

            const response =
                await fetch(
                    url,
                    {
                        credentials:
                            "include",

                        signal:
                            controller.signal,

                        headers: {
                            "accept":
                                "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"
                        }
                    }
                );


            clearTimeout(
                timeoutId
            );


            /*
             * Navigation may have happened
             * while the request was running.
             */

            if (
                !isStillOnCorrectSite()
            ) {

                return null;
            }


            /*
             * Never treat a non-OK response as
             * a console error.
             */

            if (
                !response.ok
            ) {

                return null;
            }


            const html =
                await response.text();


            /*
             * -----------------------------------------
             * BEST BUY
             * -----------------------------------------
             */

            if (
                SITE === "bestbuy"
            ) {

                if (
                    typeof RetailUPC.findBestBuyUPC !==
                    "function"
                ) {

                    return null;
                }


                const result =
                    RetailUPC.findBestBuyUPC(
                        html
                    );


                if (result) {

                    setCache(
                        url,
                        result
                    );
                }


                return result || null;
            }


            /*
             * -----------------------------------------
             * PARSE HTML
             * -----------------------------------------
             */

            const doc =
    new DOMParser()
    .parseFromString(
        html,
        "text/html"
    );


/*
 * -----------------------------------------
 * AMAZON
 * -----------------------------------------
 */

/*
 * -----------------------------------------
 * AMAZON
 * -----------------------------------------
 */

if (
    SITE === "amazon" &&
    typeof RetailUPC.extractAmazon ===
        "function"
) {

    try {

        const upc =
            RetailUPC.extractAmazon(
                doc
            );

        console.log(
            "[UPC FETCH] AMAZON RESULT:",
            upc
        );

        if (upc) {

            setCache(
                url,
                upc
            );
        }

        return upc || null;

    } catch (e) {

        console.warn(
            "[UPC FETCH] AMAZON EXTRACT FAILED:",
            e
        );

        return null;
    }
}

            /*
             * -----------------------------------------
             * EXTRACT
             * -----------------------------------------
             */

            let result =
                null;


            if (
                typeof RetailUPC.extract ===
                "function"
            ) {

                try {

                    result =
                        RetailUPC.extract(
                            SITE,
                            doc,
                            response.url
                        );

                } catch {

                    result =
                        null;
                }
            }


            /*
             * -----------------------------------------
             * WALMART NEXT_DATA FALLBACK
             * -----------------------------------------
             */

            if (
                !result &&
                SITE === "walmart" &&
                typeof RetailUPC.extractWalmart ===
                "function"
            ) {

                try {

                    result =
                        RetailUPC.extractWalmart(
                            doc
                        );

                } catch {

                    result =
                        null;
                }
            }


            if (result) {

                setCache(
                    url,
                    result
                );
            }


            return result || null;


        } catch (e) {

            clearTimeout(
                timeoutId
            );


            /*
             * If navigation happened, silently stop.
             */

            if (
                !isStillOnCorrectSite() ||
                location.href !== pageUrlAtStart
            ) {

                return null;
            }


            /*
             * AbortController timeout.
             */

            const wasTimeout =
                e &&
                e.name === "AbortError";


            /*
             * Generic failed fetch.
             */

            const isFailedFetch =
                e instanceof TypeError &&
                e.message === "Failed to fetch";


            /*
             * Retry transient failures once.
             */

            if (
                (
                    wasTimeout ||
                    isFailedFetch
                ) &&
                !isRetry
            ) {

                await new Promise(
                    resolve =>
                        setTimeout(
                            resolve,
                            600
                        )
                );


                if (
                    !isStillOnCorrectSite() ||
                    location.href !== pageUrlAtStart
                ) {

                    return null;
                }


                return fetchUPC(
                    url,
                    true
                );
            }


            /*
             * Everything else is silently ignored.
             */

            return null;
        }
    }


    /*
     * -----------------------------------------
     * ADD AMAZON / SEARCH LINKS
     * -----------------------------------------
     */

    function addAmazonLink(
        tile,
        upc
    ) {

        if (
            !tile ||
            !upc
        ) {

            return false;
        }


        /*
         * Already inserted.
         */

        if (
            tile.querySelector(
                ".retail-upc-mini"
            )
        ) {

            return true;
        }


        /*
         * -----------------------------------------
         * UPC TEXT
         * -----------------------------------------
         */

        const upcText =
            document.createElement(
                "div"
            );


        upcText.className =
            "retail-upc-mini";


        upcText.textContent =
            "UPC " + upc;


        upcText.title =
            "Click to copy UPC";


        upcText.style.cursor =
            "pointer";


        upcText.addEventListener(
            "click",
            function (e) {

                e.stopPropagation();


                const originalText =
                    "UPC " + upc;


                function showCopied() {

                    upcText.textContent =
                        "Copied!";


                    setTimeout(
                        function () {

                            if (
                                upcText
                            ) {

                                upcText.textContent =
                                    originalText;
                            }

                        },
                        1200
                    );
                }


                if (
                    navigator.clipboard &&
                    navigator.clipboard.writeText
                ) {

                    navigator.clipboard
                        .writeText(upc)
                        .then(
                            showCopied
                        )
                        .catch(
                            function () {

                                /*
                                 * Clipboard failure is
                                 * intentionally silent.
                                 */
                            }
                        );

                } else {

                    try {

                        const temp =
                            document.createElement(
                                "textarea"
                            );


                        temp.value =
                            upc;


                        temp.style.position =
                            "fixed";


                        temp.style.opacity =
                            "0";


                        document.body.appendChild(
                            temp
                        );


                        temp.focus();
                        temp.select();


                        document.execCommand(
                            "copy"
                        );


                        document.body.removeChild(
                            temp
                        );


                        showCopied();

                    } catch {

                        /*
                         * Clipboard fallback failure
                         * is intentionally silent.
                         */
                    }
                }
            }
        );


        /*
         * -----------------------------------------
         * GOOGLE
         * -----------------------------------------
         */

        const googleLink =
            document.createElement(
                "a"
            );


        googleLink.className =
            "retail-upc-extra";


        googleLink.target =
            "_blank";


        googleLink.rel =
            "noopener noreferrer";


        googleLink.href =
            "https://www.google.com/search?q=" +
            encodeURIComponent(
                upc
            );


        googleLink.textContent =
            "Google →";


        /*
         * -----------------------------------------
         * AMAZON
         * -----------------------------------------
         */

        const amazonLink =
            document.createElement(
                "a"
            );


        amazonLink.className =
            "retail-upc-extra";


        amazonLink.target =
            "_blank";


        amazonLink.rel =
            "noopener noreferrer";


        amazonLink.href =
            "https://www.amazon.com/s?k=" +
            encodeURIComponent(
                upc
            ) +
            (
                AMAZON_TAG
                    ? "&tag=" +
                      encodeURIComponent(
                          AMAZON_TAG
                      )
                    : ""
            );


        amazonLink.textContent =
            "Amazon →";


        /*
         * -----------------------------------------
         * EBAY
         * -----------------------------------------
         */

        const ebayLink =
            document.createElement(
                "a"
            );


        ebayLink.className =
            "retail-upc-extra";


        ebayLink.target =
            "_blank";


        ebayLink.rel =
            "noopener noreferrer";


        ebayLink.href =
            "https://www.ebay.com/sch/i.html?_nkw=" +
            encodeURIComponent(
                upc
            ) +
            "&mkcid=1" +
            "&mkrid=711-53200-19255-0" +
            "&siteid=0" +
            "&campid=5339188425" +
            "&customid=" +
            encodeURIComponent(
                SITE
            ) +
            "&toolid=10001" +
            "&mkevt=1";


        ebayLink.textContent =
            "eBay →";


        /*
         * -----------------------------------------
         * LINK STYLING
         * -----------------------------------------
         */

        upcText.style.display =
            "block";


        googleLink.style.display =
            "block";


        amazonLink.style.display =
            "block";


        ebayLink.style.display =
            "block";


        googleLink.style.position =
            "relative";


        amazonLink.style.position =
            "relative";


        ebayLink.style.position =
            "relative";


        googleLink.style.zIndex =
            "20";


        amazonLink.style.zIndex =
            "20";


        ebayLink.style.zIndex =
            "20";


        googleLink.style.pointerEvents =
            "auto";


        amazonLink.style.pointerEvents =
            "auto";


        ebayLink.style.pointerEvents =
            "auto";


        googleLink.style.marginTop =
            "2px";


        amazonLink.style.marginTop =
            "2px";


        ebayLink.style.marginTop =
            "2px";


        /*
         * -----------------------------------------
         * HOME DEPOT
         * -----------------------------------------
         */

        if (
            SITE === "homedepot"
        ) {

            const header =
                tile.querySelector(
                    '[data-testid="product-header"]'
                );


            const target =
                header ||
                tile;


            target.appendChild(
                upcText
            );


            target.appendChild(
                googleLink
            );


            target.appendChild(
                amazonLink
            );


            target.appendChild(
                ebayLink
            );


            upcText.style.position =
                "relative";


            upcText.style.zIndex =
                "20";


            return true;
        }


        /*
         * -----------------------------------------
         * TARGET
         * -----------------------------------------
         */

        if (
            SITE === "target"
        ) {

            const card =
                tile.closest(
                    '[data-test="@web/site-top-of-funnel/ProductCardWrapper"]'
                ) ||
                tile.closest(
                    '[data-test="@web/ProductCard/ProductCardVariantDefaultWrapper"]'
                ) ||
                tile.closest(
                    '[data-test="@web/ProductCard/ProductCardVariantDefault"]'
                ) ||
                tile;


            const details =
                card.querySelector(
                    '[data-test="product-details"]'
                );


            const parent =
                details ||
                card;


            parent.appendChild(
                upcText
            );


            parent.appendChild(
                googleLink
            );


            parent.appendChild(
                amazonLink
            );


            parent.appendChild(
                ebayLink
            );


            return true;
        }


        /*
         * -----------------------------------------
         * BEST BUY
         * -----------------------------------------
         */

        if (
            SITE === "bestbuy"
        ) {

            const title =
                tile.querySelector(
                    'a[href*="/product/"]'
                );


            if (title) {

                title.insertAdjacentElement(
                    "afterend",
                    upcText
                );


                upcText.insertAdjacentElement(
                    "afterend",
                    googleLink
                );


                googleLink.insertAdjacentElement(
                    "afterend",
                    amazonLink
                );


                amazonLink.insertAdjacentElement(
                    "afterend",
                    ebayLink
                );

            } else {

                tile.appendChild(
                    upcText
                );


                tile.appendChild(
                    googleLink
                );


                tile.appendChild(
                    amazonLink
                );


                tile.appendChild(
                    ebayLink
                );
            }


            return true;
        }


        /*
         * -----------------------------------------
         * WALMART
         * -----------------------------------------
         */

        if (
            SITE === "walmart"
        ) {

            const title =
                tile.querySelector(
                    CONFIG[SITE].title
                ) ||
                tile.querySelector(
                    '[data-automation-id="product-title"]'
                );


            const wrapper =
                document.createElement(
                    "div"
                );


            wrapper.className =
                "retail-upc-wrapper";


            wrapper.appendChild(
                upcText
            );


            wrapper.appendChild(
                googleLink
            );


            wrapper.appendChild(
                amazonLink
            );


            wrapper.appendChild(
                ebayLink
            );


            const tileStyle =
                window.getComputedStyle(
                    tile
                );


            if (
                tileStyle.position ===
                "static"
            ) {

                tile.style.position =
                    "relative";
            }


            wrapper.style.position =
                "relative";


            wrapper.style.zIndex =
                "20";


            wrapper.style.pointerEvents =
                "auto";


            tile.appendChild(
                wrapper
            );


            if (title) {

                try {

                    const titleRect =
                        title.getBoundingClientRect();


                    const tileRect =
                        tile.getBoundingClientRect();


                    const top =
                        (
                            titleRect.bottom -
                            tileRect.top
                        ) +
                        tile.scrollTop;


                    wrapper.style.marginTop =
                        Math.max(
                            0,
                            top -
                            wrapper.offsetTop
                        ) +
                        "px";

                } catch {

                    /*
                     * Layout calculation failure is
                     * intentionally silent.
                     */
                }
            }


            return true;
        }


        /*
         * -----------------------------------------
         * COSTCO
         * -----------------------------------------
         */

        if (
            SITE === "costco"
        ) {

            const productLink =
                tile.querySelector(
                    'a[href*=".product."]'
                );


            if (
                productLink &&
                productLink.parentNode
            ) {

                productLink.parentNode.insertBefore(
                    upcText,
                    productLink.nextSibling
                );


                upcText.insertAdjacentElement(
                    "afterend",
                    googleLink
                );


                googleLink.insertAdjacentElement(
                    "afterend",
                    amazonLink
                );


                amazonLink.insertAdjacentElement(
                    "afterend",
                    ebayLink
                );

            } else {

                tile.appendChild(
                    upcText
                );


                tile.appendChild(
                    googleLink
                );


                tile.appendChild(
                    amazonLink
                );


                tile.appendChild(
                    ebayLink
                );
            }


            upcText.style.position =
                "relative";


            upcText.style.zIndex =
                "1000";


            return true;
        }


        /*
         * -----------------------------------------
         * LOWE'S
         * -----------------------------------------
         */

        if (
            SITE === "lowes"
        ) {

            const title =
                tile.querySelector(
                    '[data-selector="splp-prd-ttl"]'
                );


            if (title) {

                title.insertAdjacentElement(
                    "afterend",
                    upcText
                );


                upcText.insertAdjacentElement(
                    "afterend",
                    googleLink
                );


                googleLink.insertAdjacentElement(
                    "afterend",
                    amazonLink
                );


                amazonLink.insertAdjacentElement(
                    "afterend",
                    ebayLink
                );

            } else {

                tile.appendChild(
                    upcText
                );


                tile.appendChild(
                    googleLink
                );


                tile.appendChild(
                    amazonLink
                );


                tile.appendChild(
                    ebayLink
                );
            }


            return true;
        }


        /*
         * -----------------------------------------
         * FRONTIER CO-OP
         * -----------------------------------------
         */

        if (
            SITE === "frontiercoop"
        ) {

            const productPhoto =
                tile.querySelector(
                    'a.product-item-photo[href*="/products/"]'
                );


            const wrapper =
                document.createElement(
                    "div"
                );


            wrapper.className =
                "retail-upc-wrapper";


            wrapper.appendChild(
                upcText
            );


            wrapper.appendChild(
                googleLink
            );


            wrapper.appendChild(
                amazonLink
            );


            wrapper.appendChild(
                ebayLink
            );


            if (
                productPhoto
            ) {

                productPhoto.parentNode.insertBefore(
                    wrapper,
                    productPhoto.nextSibling
                );

            } else {

                tile.appendChild(
                    wrapper
                );
            }


            return true;
        }


        /*
         * -----------------------------------------
         * AMAZON
         * -----------------------------------------
         */

        if (
            SITE === "amazon"
        ) {

            const title =
                tile.querySelector(
                    '[data-cy="title-recipe"]'
                ) ||
                tile.querySelector(
                    "h2 a"
                ) ||
                tile.querySelector(
                    "h2"
                );


            if (title) {

                title.insertAdjacentElement(
                    "afterend",
                    upcText
                );


                upcText.insertAdjacentElement(
                    "afterend",
                    googleLink
                );


          /*    googleLink.insertAdjacentElement(
                    "afterend",
                    amazonLink
                ); */


                googleLink.insertAdjacentElement(
                    "afterend",
                    ebayLink
                );

            } else {

                tile.appendChild(
                    upcText
                );


                tile.appendChild(
                    googleLink
                );


                tile.appendChild(
                    amazonLink
                );


                tile.appendChild(
                    ebayLink
                );
            }


            return true;
        }


        /*
         * -----------------------------------------
         * DEFAULT
         * -----------------------------------------
         */

        tile.appendChild(
            upcText
        );


        tile.appendChild(
            googleLink
        );


        tile.appendChild(
            amazonLink
        );


        tile.appendChild(
            ebayLink
        );


        return true;
    }


    /*
     * -----------------------------------------
     * PROCESS TILE
     * -----------------------------------------
     */

    async function processTile(
        tile,
        url
    ) {

        const upc =
            await fetchUPC(
                url
            );


        if (!upc) {
            return false;
        }


        /*
         * BEST BUY:
         * Never trust the original tile.
         */

        if (
            SITE === "bestbuy"
        ) {

            for (
                let attempt = 0;
                attempt < 8;
                attempt++
            ) {

                const currentTile =
                    findBestBuyTile(
                        url
                    );


                if (
                    currentTile
                ) {

                    return addAmazonLink(
                        currentTile,
                        upc
                    );
                }


                await new Promise(
                    resolve =>
                        setTimeout(
                            resolve,
                            400
                        )
                );
            }


            return false;
        }


        /*
         * WALMART:
         * Walmart virtualizes/recycles tiles.
         */

        if (
            SITE === "walmart"
        ) {

            for (
                let attempt = 0;
                attempt < 15;
                attempt++
            ) {

                const currentTile =
                    findWalmartTile(
                        url
                    );


                if (
                    currentTile
                ) {

                    return addAmazonLink(
                        currentTile,
                        upc
                    );
                }


                await new Promise(
                    resolve =>
                        setTimeout(
                            resolve,
                            250
                        )
                );
            }


            return false;
        }


        /*
         * OTHER RETAILERS
         */

        if (tile) {

            return addAmazonLink(
                tile,
                upc
            );
        }


        return false;
    }


    /*
     * -----------------------------------------
     * PUMP
     * -----------------------------------------
     */

    function pump() {

        while (
            active <
            SCAN_CONCURRENCY &&
            queue.length
        ) {

            const job =
                queue.shift();


            active++;


            Promise.resolve()
                .then(job)
                .catch(
                    function () {

                        /*
                         * All queue failures are intentionally
                         * silent so Chrome does not show errors.
                         */
                    }
                )
                .finally(
                    function () {

                        active--;

                        pump();
                    }
                );
        }
    }


    /*
     * -----------------------------------------
     * BEST BUY
     * -----------------------------------------
     */

    const bestBuyProcessed =
        new Set();


    const bestBuyRetryCount =
        new Map();


    function scanBestBuy() {

        if (
            !isStillOnCorrectSite()
        ) {

            return;
        }


        if (
            isProductURL(
                location.href
            )
        ) {

            return;
        }


        const products =
            getBestBuyURLs();


        let added =
            0;


        for (
            const url of products
        ) {

            const match =
                String(url).match(
                    /\/product\/.*\/sku\/(\d+)/i
                );


            if (!match) {
                continue;
            }


            const sku =
                match[1];


            if (
                bestBuyProcessed.has(
                    sku
                )
            ) {

                const currentTile =
                    findBestBuyTile(
                        url
                    );


                if (
                    currentTile &&
                    currentTile.querySelector(
                        ".retail-upc-mini"
                    )
                ) {

                    continue;
                }


                bestBuyProcessed.delete(
                    sku
                );
            }


            if (
                queuedURLs.has(
                    url
                )
            ) {

                continue;
            }


            queuedURLs.add(
                url
            );


            added++;


queue.push(
    async function () {

        try {

            const success =
                await processTile(
                    null,
                    url
                );


                        if (!upc) {

                            const retries =
                                bestBuyRetryCount.get(
                                    sku
                                ) || 0;


                            bestBuyRetryCount.set(
                                sku,
                                retries + 1
                            );


                            return;
                        }


                        const currentTile =
                            findBestBuyTile(
                                url
                            );


                        if (
                            currentTile
                        ) {

                            const inserted =
                                addAmazonLink(
                                    currentTile,
                                    upc
                                );


                            if (
                                inserted
                            ) {

                                bestBuyProcessed.add(
                                    sku
                                );
                            }
                        }

                    } finally {

                        queuedURLs.delete(
                            url
                        );
                    }
                }
            );
        }


        if (added) {
            pump();
        }
    }


    /*
     * -----------------------------------------
     * NORMAL SCAN
     * -----------------------------------------
     */

        /*
     * -----------------------------------------
     * NORMAL SCAN
     * -----------------------------------------
     */

    function scan() {

        if (
            !isStillOnCorrectSite()
        ) {
            return;
        }


        if (
            isProductURL(
                location.href
            )
        ) {
            return;
        }


        if (
            SITE === "bestbuy"
        ) {

            scanBestBuy();

            return;
        }


        const tiles =
            getTiles();


        for (
            const [url, tile] of tiles
        ) {

            if (!url) {
                continue;
            }


            if (
                queuedURLs.has(
                    url
                )
            ) {
                continue;
            }


            if (
                tile &&
                tile.querySelector(
                    ".retail-upc-mini"
                )
            ) {
                continue;
            }


            queuedURLs.add(
                url
            );


            queue.push(
                async function () {

                    try {

                        const success =
                            await processTile(
                                tile,
                                url
                            );


                        if (success) {

                            failedRetryCount.delete(
                                url
                            );

                            return;
                        }


                        const retries =
                            failedRetryCount.get(
                                url
                            ) || 0;


                        if (
                            retries < MAX_FAILED_RETRIES &&
                            isStillOnCorrectSite() &&
                            !isProductURL(
                                location.href
                            )
                        ) {

                            failedRetryCount.set(
                                url,
                                retries + 1
                            );


                            setTimeout(
                                function () {

                                    if (
                                        !isStillOnCorrectSite() ||
                                        isProductURL(
                                            location.href
                                        )
                                    ) {
                                        return;
                                    }


                                    if (
                                        queuedURLs.has(
                                            url
                                        )
                                    ) {
                                        return;
                                    }


                                    const currentTiles =
                                        getTiles();


                                    for (
                                        const [
                                            currentURL,
                                            currentTile
                                        ] of currentTiles
                                    ) {

                                        if (
                                            currentURL !== url
                                        ) {
                                            continue;
                                        }


                                        queuedURLs.add(
                                            url
                                        );


                                        queue.push(
                                            async function () {

                                                try {

                                                    const retrySuccess =
                                                        await processTile(
                                                            currentTile,
                                                            url
                                                        );


                                                    if (
                                                        retrySuccess
                                                    ) {

                                                        failedRetryCount.delete(
                                                            url
                                                        );
                                                    }

                                                } finally {

                                                    queuedURLs.delete(
                                                        url
                                                    );
                                                }
                                            }
                                        );


                                        pump();

                                        break;
                                    }

                                },
                                1200 *
                                (
                                    retries + 1
                                )
                            );
                        }

                    } finally {

                        queuedURLs.delete(
                            url
                        );
                    }
                }
            );
        }


        pump();
    }

    /*
     * -----------------------------------------
     * INITIAL SCANS
     * -----------------------------------------
     */

   const INITIAL_SCAN_DELAYS = [

    SITE === "amazon"
        ? 500
        : 2500,

    SITE === "amazon"
        ? 2500
        : 5000,

    SITE === "amazon"
        ? 5000
        : 7500,

    SITE === "amazon"
        ? 8000
        : 10000
];


    INITIAL_SCAN_DELAYS.forEach(
        delay => {

            setTimeout(
                function () {

                    if (
                        !isStillOnCorrectSite()
                    ) {

                        return;
                    }


                    if (
                        isProductURL(
                            location.href
                        )
                    ) {

                        return;
                    }


                    scan();

                },
                delay
            );
        }
    );


    /*
     * -----------------------------------------
     * BEST BUY OBSERVER
     * -----------------------------------------
     */

    if (
        SITE === "bestbuy"
    ) {

        let observer =
            null;


        let timer =
            null;


        function scheduleBestBuyScan() {

            clearTimeout(
                timer
            );


            timer =
                setTimeout(
                    function () {

                        if (
                            !isStillOnCorrectSite()
                        ) {

                            return;
                        }


                        if (
                            isProductURL(
                                location.href
                            )
                        ) {

                            return;
                        }


                        scanBestBuy();

                    },
                    1500
                );
        }


        observer =
            new MutationObserver(
                function () {

                    scheduleBestBuyScan();
                }
            );


        if (
            document.body
        ) {

            observer.observe(
                document.body,
                {
                    childList: true,
                    subtree: true
                }
            );
        }
    }


    /*
     * -----------------------------------------
     * OTHER RETAILER OBSERVER
     * -----------------------------------------
     */

    if (
        SITE === "amazon" ||
        SITE === "walmart" ||
        SITE === "target" ||
        SITE === "costco" ||
        SITE === "homedepot" ||
        SITE === "lowes" ||
        SITE === "frontiercoop"
    ) {

        let observerTimer =
            null;


        let scans =
            0;


        const MAX_SCANS =
            SITE === "walmart"
                ? 60
                : 40;


const SCAN_DELAY =
    SITE === "amazon"
        ? 400
        : SITE === "walmart"
            ? 500
            : 800;


        let lastUrl =
            location.href;


          function checkListingURL() {

            const currentUrl =
                location.href;


            if (
                currentUrl ===
                lastUrl
            ) {

                return false;
            }


            lastUrl =
                currentUrl;


            scans =
                0;


            clearTimeout(
                observerTimer
            );


            observerTimer =
                null;


            return true;
        }


        /*
         * -----------------------------------------
         * NORMAL RETAILER OBSERVER
         * -----------------------------------------
         *
         * Walmart, Target, Costco, Home Depot,
         * Lowe's and Frontier Co-op.
         *
         * Debounced so heavy DOM activity does
         * not continuously trigger scans.
         */

        let observer =
            null;


        observer =
            new MutationObserver(
                function () {

                    if (
                        !isStillOnCorrectSite()
                    ) {
                        return;
                    }


                    if (
                        isProductURL(
                            location.href
                        )
                    ) {
                        return;
                    }


                    clearTimeout(
                        observerTimer
                    );


                    observerTimer =
                        setTimeout(
                            function () {

                                if (
                                    !isStillOnCorrectSite()
                                ) {
                                    return;
                                }


                                if (
                                    isProductURL(
                                        location.href
                                    )
                                ) {
                                    return;
                                }


                                scan();

                            },
                            SCAN_DELAY
                        );
                }
            );


        /*
         * -----------------------------------------
         * AMAZON MEMORY-EFFICIENT OBSERVER
         * -----------------------------------------
         */

if (
    SITE === "amazon"
) {

    let amazonObserverTimer = null;
    let amazonLastScan = 0;

    const AMAZON_SCAN_INTERVAL = 1200;

    function scheduleAmazonScan() {

        if (
            !isStillOnCorrectSite() ||
            isProductURL(location.href)
        ) {
            return;
        }

        /*
         * Never allow multiple scan timers.
         */

        if (amazonObserverTimer) {
            return;
        }

        const now = Date.now();

        const elapsed =
            now - amazonLastScan;

        const delay =
            elapsed >= AMAZON_SCAN_INTERVAL
                ? 0
                : AMAZON_SCAN_INTERVAL - elapsed;

        amazonObserverTimer =
            setTimeout(
                function () {

                    amazonObserverTimer = null;

                    if (
                        !isStillOnCorrectSite() ||
                        isProductURL(location.href)
                    ) {
                        return;
                    }

                    amazonLastScan =
                        Date.now();

                    scan();

                },
                delay
            );
    }


    const amazonObserver =
        new MutationObserver(
            function (mutations) {

                /*
                 * Ignore mutations caused by
                 * our own UPC elements.
                 */

                let relevant = false;

                for (
                    const mutation of mutations
                ) {

                    if (
                        mutation.type !==
                        "childList"
                    ) {
                        continue;
                    }

                    for (
                        const node of mutation.addedNodes
                    ) {

                        if (
                            node.nodeType !== 1
                        ) {
                            continue;
                        }

                        /*
                         * Ignore our own additions.
                         */

                        if (
                            node.classList &&
                            (
                                node.classList.contains(
                                    "retail-upc-mini"
                                ) ||
                                node.classList.contains(
                                    "retail-upc-extra"
                                ) ||
                                node.classList.contains(
                                    "retail-upc-wrapper"
                                )
                            )
                        ) {
                            continue;
                        }

                        /*
                         * Amazon product cards / links.
                         */

                        if (
                            node.matches &&
                            (
                                node.matches(
                                    "[data-asin]"
                                ) ||
                                node.matches(
                                    'a[href*="/dp/"]'
                                ) ||
                                node.matches(
                                    'a[href*="/gp/product/"]'
                                ) ||
                                node.querySelector?.(
                                    "[data-asin], a[href*='/dp/'], a[href*='/gp/product/']"
                                )
                            )
                        ) {

                            relevant = true;
                            break;
                        }
                    }

                    if (relevant) {
                        break;
                    }
                }

                if (relevant) {
                    scheduleAmazonScan();
                }
            }
        );


    if (document.body) {

        amazonObserver.observe(
            document.body,
            {
                childList: true,
                subtree: true
            }
        );
    }
}
      
        if (
            document.body
        ) {

            observer.observe(
                document.body,
                {
                    childList: true,
                    subtree: true
                }
            );
        }


        /*
         * -----------------------------------------
         * PERIODIC URL CHECK
         * -----------------------------------------
         */

        setInterval(
            function () {

                if (
                    !isStillOnCorrectSite()
                ) {

                    return;
                }


                const changed =
                    checkListingURL();


                if (
                    isProductURL(
                        location.href
                    )
                ) {

                    return;
                }


                if (
                    changed
                ) {

                    scans =
                        0;


                    clearTimeout(
                        observerTimer
                    );


                    observerTimer =
                        setTimeout(
                            function () {

                                if (
                                    !isStillOnCorrectSite()
                                ) {

                                    return;
                                }


                                if (
                                    isProductURL(
                                        location.href
                                    )
                                ) {

                                    return;
                                }


                                scan();

                            },
                            1000
                        );
                }

            },
            1000
        );
    }

})();