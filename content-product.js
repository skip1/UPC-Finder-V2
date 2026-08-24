// Retail UPC Finder - Product Pages
// Walmart, Target, Best Buy, Costco, Home Depot, and Lowe's.
//
// Handles SPA navigation without requiring a manual refresh.
console.log(
    "🔥 RETAIL UPC content-product.js LOADED 🔥",
    location.href
);
(function() {


    /*
     * -----------------------------------------
     * PRODUCT CONTROLLER
     * -----------------------------------------
     */

    if (window.retailUPCProductController) {


        return;
    }


    window.retailUPCProductController = true;


    /*
     * -----------------------------------------
     * SITE
     * -----------------------------------------
     *
     * Needed for eBay customid tracking in
     * insertBadge().
     */

    function getSite() {

        const host =
            location.hostname.toLowerCase();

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
        if (host.includes("amazon"))
            return "amazon";

        return null;
    }


    const SITE =
        getSite();


    /*
     * -----------------------------------------
     * RETAIL UPC MODULE
     * -----------------------------------------
     *
     * Do not assume upc.js has already executed.
     */

    function getRetailUPC() {

        return window.RetailUPC || null;
    }


    async function waitForRetailUPC(
        attempts = 20,
        delay = 100
    ) {

        for (
            let i = 0; i < attempts; i++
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
                    delay
                )
            );
        }


       


        return null;
    }


    /*
     * -----------------------------------------
     * PRODUCT PAGE CHECK
     * -----------------------------------------
     */

    function isProductPage() {

        const host =
            location.hostname.toLowerCase();


        const path =
            location.pathname;


        if (host.includes("target"))
            return /\/p\//.test(path);


        if (host.includes("walmart"))
            return /\/ip\/[^/?#]+\/\d+/.test(path);


        if (host.includes("bestbuy"))
            return /\/product\/.*\/sku\/\d+/i.test(path);


        if (host.includes("costco"))
            return (
                /\/[^/?#]+\.product\.\d+\.html/i.test(path) ||
                /\/p\/-\/[^/?#]+\/\d+/i.test(path)
            );


        if (host.includes("homedepot"))
            return /\/(?:p|pep)\/[^/?#]+\/\d+/.test(path);


        if (host.includes("lowes"))
            return /\/pd\/[^/?#]+\/\d+/.test(path);

        if (host.includes("frontiercoop"))
            return /^\/products\/[^/]+/.test(path);

        if (host.includes("amazon"))
            return (
        /\/dp\/[A-Z0-9]{10}/i.test(path) ||
        /\/gp\/product\/[A-Z0-9]{10}/i.test(path)
    );


        return false;
    }


    /*
     * -----------------------------------------
     * NEXT_DATA
     * -----------------------------------------
     */

    function getNextData() {

        const script =
            document.getElementById(
                "__NEXT_DATA__"
            );


        if (!script)
            return null;


        try {

            return JSON.parse(
                script.textContent
            );

        } catch (e) {


            return null;
        }
    }


    /*
     * -----------------------------------------
     * WALMART
     * -----------------------------------------
     */

    function extractWalmartUPC() {

        const RetailUPC =
            getRetailUPC();


        if (!RetailUPC) {


            return null;
        }


        const data =
            getNextData();


        if (data) {

            const upc =
                RetailUPC.extractWalmart(
                    document
                );


            if (upc)
                return upc;
        }


        /*
         * Visible UPC fallback.
         */

        const candidates =
            document.querySelectorAll(
                "div, tr, li, span"
            );


        for (
            const el of candidates
        ) {

            const text =
                el.textContent.trim();


            if (
                text.length < 80 &&
                /^UPC[:\s]/i.test(text)
            ) {

                const match =
                    text.match(
                        /UPC[:\s]+([0-9]{8,14})/i
                    );


                if (match) {

                    const digits =
                        match[1]
                        .replace(
                            /\D/g,
                            ""
                        );


                    if (
                        digits.length === 12 &&
                        RetailUPC.isValidUPC(
                            digits
                        )
                    ) {

                        return digits;
                    }
                }
            }
        }


        return null;
    }


    /*
     * -----------------------------------------
     * BEST BUY
     * -----------------------------------------
     */

    function extractBestBuyUPC() {

        const RetailUPC =
            getRetailUPC();


        if (!RetailUPC)
            return null;


        /*
         * Search scripts.
         */

        const scripts =
            document.querySelectorAll(
                "script"
            );


        for (
            const script of scripts
        ) {

            const text =
                script.textContent;


            if (
                !text ||
                text.length < 12
            ) {

                continue;
            }


            const limited =
                text.length > 500000 ?
                text.substring(
                    0,
                    500000
                ) :
                text;


            const upc =
                RetailUPC.findBestBuyUPC(
                    limited
                );


            if (upc)
                return upc;
        }


        /*
         * Body fallback.
         */

        const body =
            document.body;


        if (!body)
            return null;


        const text =
            body.textContent || "";


        const limitedText =
            text.length > 500000 ?
            text.substring(
                0,
                500000
            ) :
            text;


        const upc =
            RetailUPC.findBestBuyUPC(
                limitedText
            );


        if (upc) {


            return upc;
        }


        return null;
    }


    /*
     * -----------------------------------------
     * TARGET
     * -----------------------------------------
     */

    function extractTargetUPC() {

        const RetailUPC =
            getRetailUPC();


        if (!RetailUPC)
            return null;


        const upc =
            RetailUPC.extractTarget(
                document,
                location.href
            );


        return upc;
    }


    /*
     * -----------------------------------------
     * COSTCO
     * -----------------------------------------
     */

    function extractCostcoUPC() {

        const RetailUPC =
            getRetailUPC();


        if (!RetailUPC)
            return null;


        const upc =
            RetailUPC.extract(
                "costco",
                document,
                location.href
            );


        return upc;
    }


    /*
     * -----------------------------------------
     * HOME DEPOT
     * -----------------------------------------
     */

    function extractHomeDepotUPC() {

        const RetailUPC =
            getRetailUPC();


        if (!RetailUPC)
            return null;


        const upc =
            RetailUPC.extract(
                "homedepot",
                document,
                location.href
            );


        return upc;
    }


    /*
     * -----------------------------------------
     * LOWE'S
     * -----------------------------------------
     */

    function extractLowesUPC() {

        const RetailUPC =
            getRetailUPC();


        if (!RetailUPC)
            return null;


        const upc =
            RetailUPC.extract(
                "lowes",
                document,
                location.href
            );


        return upc;
    }
    /*
     * -----------------------------------------
     * FRONTIER CO-OP
     * -----------------------------------------
     */

    function extractFrontierUPC() {


        const RetailUPC =
            getRetailUPC();


        if (!RetailUPC) {


            return null;
        }


        try {

            const upc =
                RetailUPC.extract(
                    "frontiercoop",
                    document,
                    location.href
                );


            return upc || null;


        } catch  {

           


            return null;
        }
    }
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

/*
 * -----------------------------------------
 * AMAZON
 * -----------------------------------------
 */

function extractAmazonUPC() {

    console.log(
        "[UPC AMAZON] extractAmazonUPC() START",
        location.href
    );

    const RetailUPC =
        getRetailUPC();

    console.log(
        "[UPC AMAZON] RetailUPC:",
        RetailUPC ? "LOADED" : "NOT LOADED"
    );

    if (!RetailUPC) {

        console.log(
            "[UPC AMAZON] ERROR: RetailUPC is not available"
        );

        return null;
    }


    /*
     * -----------------------------------------
     * CHECK AMAZON PRODUCT PAGE
     * -----------------------------------------
     */

    console.log(
        "[UPC AMAZON] pathname:",
        location.pathname
    );

    console.log(
        "[UPC AMAZON] isProductPage():",
        isProductPage()
    );


    /*
     * -----------------------------------------
     * USE SHARED AMAZON EXTRACTOR
     * -----------------------------------------
     */

    if (
        typeof RetailUPC.extractAmazon !==
        "function"
    ) {

        console.log(
            "[UPC AMAZON] ERROR: RetailUPC.extractAmazon is NOT a function"
        );

        console.log(
            "[UPC AMAZON] Available RetailUPC methods:",
            Object.keys(RetailUPC)
        );

        return null;
    }


    console.log(
        "[UPC AMAZON] Calling RetailUPC.extractAmazon(document)..."
    );


    try {

        const upc =
            RetailUPC.extractAmazon(
                document
            );


        console.log(
            "[UPC AMAZON] extractAmazon RESULT:",
            upc
        );


        if (upc) {

            console.log(
                "[UPC AMAZON] SUCCESS - UPC FOUND:",
                upc
            );

            return upc;
        }


        console.log(
            "[UPC AMAZON] No UPC found"
        );


    } catch (e) {

        console.log(
            "[UPC AMAZON] EXTRACT ERROR:",
            e
        );
    }


    return null;
}
    /*
     * -----------------------------------------
     * LIVE EXTRACTION
     * -----------------------------------------
     */

    function extractUPC() {

        const host =
            location.hostname.toLowerCase();


        if (host.includes("walmart"))
            return extractWalmartUPC();


        if (host.includes("target"))
            return extractTargetUPC();


        if (host.includes("bestbuy"))
            return extractBestBuyUPC();


        if (host.includes("costco"))
            return extractCostcoUPC();


        if (host.includes("homedepot"))
            return extractHomeDepotUPC();


        if (host.includes("lowes"))
            return extractLowesUPC();

        /*
         * FRONTIER CO-OP
         */

        if (
            host.includes("frontiercoop")
        ) {


            return extractFrontierUPC();
        }
        if (host.includes("amazon"))
    return extractAmazonUPC();


        return null;
    }


    /*
     * -----------------------------------------
     * FETCH FALLBACK
     * -----------------------------------------
     */

    const fetchedProductUPC =
        new Map();


    async function fetchProductUPC(url) {

        if (!url)
            return null;


        /*
         * Capture the page's own URL before the fetch
         * starts, so we can tell afterward whether the
         * user actually navigated away (a real reason
         * to expect a cancelled fetch) versus the
         * request simply failing while they stayed put.
         */

        const pageUrlAtStart =
            location.href;


        if (
            fetchedProductUPC.has(url)
        ) {

            return fetchedProductUPC.get(url);
        }


        try {

            const response =
                await fetch(
                    url, {
                        credentials: "include",

                        headers: {
                            "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",

                            "cache-control": "no-cache"
                        }
                    }
                );


            if (!response.ok) {

                fetchedProductUPC.set(
                    url,
                    null
                );


                return null;
            }


            const html =
                await response.text();


            const RetailUPC =
                await waitForRetailUPC();


            if (!RetailUPC) {

                fetchedProductUPC.set(
                    url,
                    null
                );


                return null;
            }


            const host =
                location.hostname.toLowerCase();


            /*
             * BEST BUY
             */

            if (
                host.includes("bestbuy")
            ) {

                const upc =
                    RetailUPC.findBestBuyUPC(
                        html
                    );


                fetchedProductUPC.set(
                    url,
                    upc || null
                );


                return upc || null;
            }


            /*
             * Parse HTML.
             */

            const doc =
                new DOMParser()
                .parseFromString(
                    html,
                    "text/html"
                );


            let site =
                RetailUPC.getSite(
                    host
                );


            if (!site) {

                fetchedProductUPC.set(
                    url,
                    null
                );


                return null;
            }


            let upc = null;


            if (
                site === "target"
            ) {

                upc =
                    RetailUPC.extractTarget(
                        doc,
                        response.url
                    );

            } else {

                upc =
                    RetailUPC.extract(
                        site,
                        doc,
                        response.url
                    );
            }


            fetchedProductUPC.set(
                url,
                upc || null
            );


            return upc || null;


        } catch (e) {

           

               


            fetchedProductUPC.set(
                url,
                null
            );


            return null;
        }
    }


    /*
     * -----------------------------------------
     * PRODUCT PAGE BADGE
     * -----------------------------------------
     */

   function insertBadge(upc) {

    console.log(
        "[UPC BADGE] ================================"
    );

    console.log(
        "[UPC BADGE] insertBadge() START",
        {
            upc: upc,
            url: location.href
        }
    );

    if (!upc) {

        console.log(
            "[UPC BADGE] STOP: no UPC"
        );

        return false;
    }


    /*
     * -----------------------------------------
     * SITE
     * -----------------------------------------
     */

    const host =
        location.hostname.toLowerCase();

    const isAmazon =
        host.includes("amazon");

    console.log(
        "[UPC BADGE] Host:",
        host
    );

    console.log(
        "[UPC BADGE] isAmazon:",
        isAmazon
    );


    /*
     * -----------------------------------------
     * FIND EXISTING BADGE
     * -----------------------------------------
     */

    let existing =
        document.getElementById(
            "retail-upc-badge"
        );


    if (existing) {

        const rect =
            existing.getBoundingClientRect();

        const style =
            window.getComputedStyle(
                existing
            );

        console.log(
            "[UPC BADGE] Existing badge found:",
            existing
        );

        console.log(
            "[UPC BADGE] Existing badge diagnostics:",
            {
                connected:
                    existing.isConnected,

                text:
                    existing.textContent,

                display:
                    style.display,

                visibility:
                    style.visibility,

                opacity:
                    style.opacity,

                width:
                    rect.width,

                height:
                    rect.height,

                top:
                    rect.top,

                left:
                    rect.left,

                parent:
                    existing.parentElement,

                parentTag:
                    existing.parentElement
                        ?.tagName,

                parentId:
                    existing.parentElement
                        ?.id,

                parentClass:
                    existing.parentElement
                        ?.className,

                productUrl:
                    existing.dataset.productUrl,

                upc:
                    existing.dataset.upc
            }
        );


        /*
         * If the badge is actually visible and
         * contains the correct UPC, keep it.
         */

        const visible =
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            style.opacity !== "0" &&
            rect.width > 0 &&
            rect.height > 0;


        const correctUPC =
            existing.dataset.upc ===
            String(upc);


        if (
            visible &&
            correctUPC
        ) {

            console.log(
                "[UPC BADGE] Existing badge is VALID and visible - keeping it"
            );

            return true;
        }


        /*
         * Existing badge is stale/broken.
         */

        console.log(
            "[UPC BADGE] Existing badge is INVALID or INVISIBLE - removing it"
        );

        existing.remove();

        existing = null;
    }


    /*
     * -----------------------------------------
     * FIND PRODUCT TITLE
     * -----------------------------------------
     */

    let titleEl = null;


    if (isAmazon) {

        console.log(
            "[UPC BADGE] Searching for Amazon title..."
        );


        const selectors = [

            "#productTitle",

            "#title span",

            "#title",

            "h1#title",

            "h1.a-size-large",

            "h1"
        ];


        for (
            const selector of selectors
        ) {

            titleEl =
                document.querySelector(
                    selector
                );


            if (
                titleEl &&
                titleEl.textContent.trim()
            ) {

                console.log(
                    "[UPC BADGE] Amazon title FOUND using:",
                    selector
                );

                break;
            }

            titleEl = null;
        }

    } else if (
        host.includes("frontiercoop")
    ) {

        titleEl =
            document.querySelector(
                '.product-info-main p.attribute-name[itemprop="name"]'
            ) ||

            document.querySelector(
                '.product-info-main .attribute-name'
            ) ||

            document.querySelector(
                'p.attribute-name[itemprop="name"]'
            );

    } else {

        titleEl =
            document.querySelector(
                "h1"
            );
    }


    /*
     * -----------------------------------------
     * TITLE NOT FOUND
     * -----------------------------------------
     */

    if (!titleEl) {

        console.log(
            "[UPC BADGE] ERROR: Product title NOT FOUND"
        );

        console.log(
            "[UPC BADGE] Amazon title candidates:",
            {
                productTitle:
                    document.querySelector(
                        "#productTitle"
                    ),

                title:
                    document.querySelector(
                        "#title"
                    ),

                h1:
                    document.querySelector(
                        "h1"
                    )
            }
        );

        return false;
    }


    const titleText =
        titleEl.textContent
            ?.trim();


    console.log(
        "[UPC BADGE] Title:",
        titleText
    );


    if (!titleText) {

        console.log(
            "[UPC BADGE] ERROR: title is empty"
        );

        return false;
    }


    /*
     * -----------------------------------------
     * CREATE BADGE
     * -----------------------------------------
     */

    const container =
        document.createElement(
            "div"
        );


    container.id =
        "retail-upc-badge";


    container.className =
        "retail-upc-badge";


    container.dataset.upc =
        String(upc);


    container.dataset.productUrl =
        location.href;


    /*
     * Amazon inline styles
     */

    if (isAmazon) {

        container.style.display =
            "block";

        container.style.visibility =
            "visible";

        container.style.opacity =
            "1";

        container.style.width =
            "fit-content";

        container.style.marginTop =
            "8px";

        container.style.marginBottom =
            "8px";

        container.style.position =
            "relative";

        container.style.zIndex =
            "999999";

        container.style.fontSize =
            "14px";

        console.log(
            "[UPC BADGE] Amazon styles applied"
        );
    }


    /*
     * -----------------------------------------
     * UPC LABEL
     * -----------------------------------------
     */

    const label =
        document.createElement(
            "span"
        );

    label.className =
        "retail-upc-label";

    label.textContent =
        "UPC: ";


    /*
     * -----------------------------------------
     * UPC VALUE
     * -----------------------------------------
     */

    const value =
        document.createElement(
            "span"
        );

    value.className =
        "retail-upc-value";

    value.textContent =
        String(upc);

    value.title =
        "Click to copy UPC";

    value.style.cursor =
        "pointer";


    /*
     * Copy UPC
     */

    value.addEventListener(
        "click",
        function(e) {

            e.preventDefault();

            e.stopPropagation();


            const originalText =
                String(upc);


            function showCopied() {

                value.textContent =
                    "Copied!";


                setTimeout(
                    function() {

                        value.textContent =
                            originalText;

                    },
                    1200
                );
            }


            if (
                navigator.clipboard &&
                navigator.clipboard.writeText
            ) {

                navigator.clipboard
                    .writeText(
                        originalText
                    )
                    .then(
                        showCopied
                    )
                    .catch(
                        function() {

                            console.log(
                                "[UPC BADGE] Clipboard write failed"
                            );

                        }
                    );

            } else {

                try {

                    const temp =
                        document.createElement(
                            "textarea"
                        );

                    temp.value =
                        originalText;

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

                } catch (err) {

                    console.log(
                        "[UPC BADGE] Clipboard fallback failed:",
                        err
                    );
                }
            }
        }
    );


    /*
     * -----------------------------------------
     * GOOGLE
     * -----------------------------------------
     */

    const google =
        document.createElement(
            "a"
        );

    google.className =
        "retail-upc-link";

    google.href =
        "https://www.google.com/search?q=" +
        encodeURIComponent(upc);

    google.target =
        "_blank";

    google.rel =
        "noopener noreferrer";

    google.textContent =
        " Google";


    /*
     * -----------------------------------------
     * AMAZON
     * -----------------------------------------
     */

    let amazon = null;


    if (!isAmazon) {

        amazon =
            document.createElement(
                "a"
            );

        amazon.className =
            "retail-upc-link";

        amazon.href =
            "https://www.amazon.com/s?k=" +
            encodeURIComponent(upc);

        amazon.target =
            "_blank";

        amazon.rel =
            "noopener noreferrer";

        amazon.textContent =
            " Amazon";
    }


    /*
     * -----------------------------------------
     * EBAY
     * -----------------------------------------
     */

    const ebay =
        document.createElement(
            "a"
        );

    ebay.className =
        "retail-upc-link";

    ebay.href =
        "https://www.ebay.com/sch/i.html?_nkw=" +
        encodeURIComponent(upc) +
        "&mkcid=1" +
        "&mkrid=711-53200-19255-0" +
        "&siteid=0" +
        "&campid=5339188425" +
        "&customid=" +
        encodeURIComponent(
            SITE || "unknown"
        ) +
        "&toolid=10001" +
        "&mkevt=1";

    ebay.target =
        "_blank";

    ebay.rel =
        "noopener noreferrer";

    ebay.textContent =
        " eBay";


    /*
     * -----------------------------------------
     * BUILD
     * -----------------------------------------
     */

    container.appendChild(
        label
    );

    container.appendChild(
        value
    );

    container.appendChild(
        document.createTextNode(
            " · "
        )
    );

    container.appendChild(
        google
    );


    if (amazon) {

        container.appendChild(
            document.createTextNode(
                " · "
            )
        );

        container.appendChild(
            amazon
        );
    }


    container.appendChild(
        document.createTextNode(
            " · "
        )
    );

    container.appendChild(
        ebay
    );


    /*
     * -----------------------------------------
     * INSERT
     * -----------------------------------------
     */

    console.log(
        "[UPC BADGE] Attempting insertion after:",
        titleEl
    );


    try {

        titleEl.insertAdjacentElement(
            "afterend",
            container
        );

    } catch (e) {

        console.log(
            "[UPC BADGE] INSERT ERROR:",
            e
        );

        return false;
    }


    /*
     * -----------------------------------------
     * VERIFY
     * -----------------------------------------
     */

    const inserted =
        document.getElementById(
            "retail-upc-badge"
        );


    if (!inserted) {

        console.log(
            "[UPC BADGE] ERROR: Badge NOT found after insertion"
        );

        return false;
    }


    const rect =
        inserted.getBoundingClientRect();


    const style =
        window.getComputedStyle(
            inserted
        );


    console.log(
        "[UPC BADGE] INSERT SUCCESS",
        {
            element:
                inserted,

            text:
                inserted.textContent,

            parent:
                inserted.parentElement,

            parentTag:
                inserted.parentElement
                    ?.tagName,

            parentId:
                inserted.parentElement
                    ?.id,

            parentClass:
                inserted.parentElement
                    ?.className,

            display:
                style.display,

            visibility:
                style.visibility,

            opacity:
                style.opacity,

            width:
                rect.width,

            height:
                rect.height,

            top:
                rect.top,

            left:
                rect.left,

            upc:
                inserted.dataset.upc,

            url:
                inserted.dataset.productUrl
        }
    );


    /*
     * Force a repaint.
     */

    void inserted.offsetHeight;


    console.log(
        "[UPC BADGE] FINAL BADGE HTML:",
        inserted.outerHTML
    );


    return true;
}
    function removeBadge() {

        const badge =
            document.getElementById(
                "retail-upc-badge"
            );


        if (badge)
            badge.remove();
    }


    /*
     * -----------------------------------------
     * STATE
     * -----------------------------------------
     */

    let lastUrl =
        location.href;


    let runTimer =
        null;


    let retryTimer =
        null;


    let retryCount =
        0;


    const MAX_RETRIES =
        10;


    let runInProgress =
        false;


    /*
     * -----------------------------------------
     * RESET
     * -----------------------------------------
     */

    function resetProductState() {

        retryCount = 0;


        clearTimeout(
            runTimer
        );


        clearTimeout(
            retryTimer
        );


        runTimer = null;
        retryTimer = null;


        removeBadge();
    }


    /*
     * -----------------------------------------
     * RUN
     * -----------------------------------------
     */

    async function run() {

    console.log(
        "[UPC DEBUG] ================================"
    );

    console.log(
        "[UPC DEBUG] run() START",
        location.href
    );


    if (runInProgress) {

        console.log(
            "[UPC DEBUG] STOP: runInProgress = true"
        );

        return false;
    }


    const productPage =
        isProductPage();


    console.log(
        "[UPC DEBUG] isProductPage():",
        productPage
    );


    if (!productPage) {

        console.log(
            "[UPC DEBUG] STOP: NOT A PRODUCT PAGE"
        );

        removeBadge();

        return false;
    }


    const currentUrl =
        location.href;


    console.log(
        "[UPC DEBUG] currentUrl:",
        currentUrl
    );


    const existing =
        document.getElementById(
            "retail-upc-badge"
        );


    console.log(
        "[UPC DEBUG] Existing badge:",
        !!existing
    );


    if (existing) {

        console.log(
            "[UPC DEBUG] Existing badge URL:",
            existing.dataset.productUrl
        );


        if (
            existing.dataset.productUrl ===
            currentUrl
        ) {

            console.log(
                "[UPC DEBUG] STOP: Badge already exists for this URL"
            );

            return true;
        }


        console.log(
            "[UPC DEBUG] Removing badge from previous product"
        );

        existing.remove();
    }


    runInProgress =
        true;


    console.log(
        "[UPC DEBUG] runInProgress = true"
    );


    let upc = null;


    try {

        /*
         * -----------------------------------------
         * WAIT FOR RETAIL UPC
         * -----------------------------------------
         */

        console.log(
            "[UPC DEBUG] Waiting for RetailUPC..."
        );


        const RetailUPC =
            await waitForRetailUPC();


        console.log(
            "[UPC DEBUG] RetailUPC loaded:",
            !!RetailUPC
        );


        if (!RetailUPC) {

            console.log(
                "[UPC DEBUG] STOP: RetailUPC NOT AVAILABLE"
            );

            runInProgress =
                false;

            return false;
        }


        /*
         * -----------------------------------------
         * SITE
         * -----------------------------------------
         */

        const hostname =
            location.hostname.toLowerCase();


        console.log(
            "[UPC DEBUG] hostname:",
            hostname
        );


        console.log(
            "[UPC DEBUG] SITE:",
            SITE
        );


        /*
         * -----------------------------------------
         * AMAZON
         * -----------------------------------------
         */

        if (
            hostname.includes("amazon")
        ) {

            console.log(
                "[UPC DEBUG] AMAZON PRODUCT DETECTED"
            );


            console.log(
                "[UPC DEBUG] Calling extractAmazonUPC()..."
            );


            upc =
                extractAmazonUPC();


            console.log(
                "[UPC DEBUG] extractAmazonUPC() returned:",
                upc
            );

        }


        /*
         * -----------------------------------------
         * FRONTIER
         * -----------------------------------------
         */

        else if (
            hostname.includes("frontiercoop")
        ) {

            console.log(
                "[UPC DEBUG] FRONTIER PRODUCT DETECTED"
            );


            upc =
                RetailUPC.extractFrontier(
                    document
                );


            console.log(
                "[UPC DEBUG] Frontier UPC:",
                upc
            );

        }


        /*
         * -----------------------------------------
         * ALL OTHER SITES
         * -----------------------------------------
         */

        else {

            console.log(
                "[UPC DEBUG] Calling extractUPC()..."
            );


            upc =
                extractUPC();


            console.log(
                "[UPC DEBUG] extractUPC() returned:",
                upc
            );
        }


        /*
         * -----------------------------------------
         * EXTRACTION RESULT
         * -----------------------------------------
         */

        console.log(
            "[UPC DEBUG] LIVE EXTRACTION RESULT:",
            upc
        );


        /*
         * -----------------------------------------
         * FETCH FALLBACK
         * -----------------------------------------
         */

        if (!upc) {

            console.log(
                "[UPC DEBUG] No live UPC. Considering fetch fallback..."
            );


            if (
                !hostname.includes("homedepot")
            ) {

                console.log(
                    "[UPC DEBUG] Calling fetchProductUPC()..."
                );


                upc =
                    await fetchProductUPC(
                        currentUrl
                    );


                console.log(
                    "[UPC DEBUG] fetchProductUPC() returned:",
                    upc
                );

            } else {

                console.log(
                    "[UPC DEBUG] Home Depot fetch fallback skipped"
                );
            }
        }


    } catch (e) {

        console.log(
            "[UPC DEBUG] RUN EXCEPTION:",
            e
        );


        console.log(
            "[UPC DEBUG] RUN EXCEPTION STACK:",
            e && e.stack
        );


        upc = null;
    }


    runInProgress =
        false;


    console.log(
        "[UPC DEBUG] runInProgress = false"
    );


    /*
     * -----------------------------------------
     * NO UPC
     * -----------------------------------------
     */

    if (!upc) {

        console.log(
            "[UPC DEBUG] STOP: NO UPC FOUND"
        );

        return false;
    }


    console.log(
        "[UPC DEBUG] UPC READY FOR BADGE:",
        upc
    );


    /*
     * -----------------------------------------
     * URL CHECK
     * -----------------------------------------
     */

    if (
        location.href !== currentUrl
    ) {

        console.log(
            "[UPC DEBUG] STOP: URL CHANGED DURING EXTRACTION",
            {
                original: currentUrl,
                current: location.href
            }
        );

        return false;
    }


    /*
     * -----------------------------------------
     * INSERT BADGE
     * -----------------------------------------
     */

    console.log(
        "[UPC DEBUG] >>> CALLING insertBadge() <<<"
    );


    const inserted =
        insertBadge(upc);


    console.log(
        "[UPC DEBUG] insertBadge() returned:",
        inserted
    );


    if (!inserted) {

        console.log(
            "[UPC DEBUG] STOP: insertBadge() FAILED"
        );

        return false;
    }


    /*
     * -----------------------------------------
     * SAVE STATE
     * -----------------------------------------
     */

    const newBadge =
        document.getElementById(
            "retail-upc-badge"
        );


    console.log(
        "[UPC DEBUG] Badge after insertion:",
        newBadge
    );


    if (newBadge) {

        newBadge.dataset.productUrl =
            currentUrl;

        newBadge.dataset.upc =
            upc;


        console.log(
            "[UPC DEBUG] Badge state saved:",
            {
                productUrl:
                    newBadge.dataset.productUrl,

                upc:
                    newBadge.dataset.upc
            }
        );

    } else {

        console.log(
            "[UPC DEBUG] WARNING: Badge not found after insertBadge()"
        );
    }


    retryCount =
        0;


    console.log(
        "[UPC DEBUG] ================================"
    );

    console.log(
        "[UPC DEBUG] RUN SUCCESS"
    );

    console.log(
        "[UPC DEBUG] ================================"
    );


    return true;
}
    /*
     * -----------------------------------------
     * SCHEDULE RUN
     * -----------------------------------------
     */

    function scheduleRun(delay) {

        clearTimeout(
            runTimer
        );


        runTimer =
            setTimeout(
                async function() {

                        runTimer = null;


                        if (
                            location.href !== lastUrl
                        ) {

                            return;
                        }


                        if (!isProductPage()) {

                            removeBadge();

                            return;
                        }


                        const success =
                            await run();


                        if (success) {

                            retryCount = 0;

                            return;
                        }


                        if (
                            retryCount <
                            MAX_RETRIES
                        ) {

                            retryCount++;


                            const retryDelay =
                                Math.min(
                                    500 +
                                    retryCount * 250,
                                    2500
                                );


                            clearTimeout(
                                retryTimer
                            );


                            retryTimer =
                                setTimeout(
                                    function() {

                                        retryTimer =
                                            null;


                                        scheduleRun(
                                            0
                                        );

                                    },
                                    retryDelay
                                );
                        }

                    },
                    delay
            );
    }


    /*
     * -----------------------------------------
     * URL CHANGE
     * -----------------------------------------
     */

    function checkUrl() {

        const currentUrl =
            location.href;


        if (
            currentUrl === lastUrl
        ) {

            return false;
        }


        lastUrl =
            currentUrl;


        resetProductState();


        if (
            isProductPage()
        ) {

            scheduleRun(
                300
            );

        } else {

        }


        return true;
    }


    /*
     * -----------------------------------------
     * INITIAL RUN
     * -----------------------------------------
     */

    if (
        isProductPage()
    ) {

        run().then(
            function(success) {

                if (!success) {

                    scheduleRun(
                        500
                    );
                }
            }
        );

    } else {

    }


    /*
     * -----------------------------------------
     * DEBOUNCED MUTATION OBSERVER
     * -----------------------------------------
     */

    let mutationTimer =
        null;


    function scheduleMutationCheck() {

        clearTimeout(
            mutationTimer
        );


        mutationTimer =
            setTimeout(
                function() {

                    mutationTimer =
                        null;


                    if (
                        checkUrl()
                    ) {

                        return;
                    }


                    if (
                        isProductPage() &&
                        !document.getElementById(
                            "retail-upc-badge"
                        ) &&
                        !runInProgress
                    ) {

                        scheduleRun(
                            250
                        );
                    }

                },
                250
            );
    }


    if (document.body) {

        const observer =
            new MutationObserver(
                function() {

                    scheduleMutationCheck();

                }
            );


        observer.observe(
            document.body, {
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
        function() {

            checkUrl();

        },
        500
    );


    /*
     * -----------------------------------------
     * POPSTATE
     * -----------------------------------------
     */

    window.addEventListener(
        "popstate",
        function() {


            lastUrl =
                location.href;


            resetProductState();


            if (
                isProductPage()
            ) {

                scheduleRun(
                    300
                );
            }
        }
    );


    /*
     * -----------------------------------------
     * BEST BUY EXTRA RETRY
     * -----------------------------------------
     */

    if (
        location.hostname
        .toLowerCase()
        .includes("bestbuy")
    ) {

        let bestBuyTimer =
            null;


        function scheduleBestBuyRun(
            delay
        ) {

            clearTimeout(
                bestBuyTimer
            );


            bestBuyTimer =
                setTimeout(
                    function() {

                        bestBuyTimer =
                            null;


                        if (
                            location.href !==
                            lastUrl
                        ) {

                            checkUrl();

                            return;
                        }


                        if (
                            !isProductPage()
                        ) {

                            return;
                        }


                        if (
                            document.getElementById(
                                "retail-upc-badge"
                            )
                        ) {

                            return;
                        }


                        scheduleRun(
                            0
                        );


                        if (
                            retryCount <
                            MAX_RETRIES
                        ) {

                            scheduleBestBuyRun(
                                1200
                            );
                        }

                    },
                    delay
                );
        }


        scheduleBestBuyRun(
            1000
        );
    }


})();