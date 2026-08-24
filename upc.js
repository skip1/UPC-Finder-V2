// Retail UPC Finder - UPC Extraction
// Supports Walmart, Target, Best Buy, Costco,
// Home Depot, and Lowe's.

(function() {


    /*
     * -----------------------------------------
     * DO NOT LOAD TWICE
     * -----------------------------------------
     */

    if (window.RetailUPC) {


        return;
    }


    const RetailUPC = {};


    /*
     * -----------------------------------------
     * UPC VALIDATION
     * -----------------------------------------
     */

    RetailUPC.isValidUPC = function(code) {

        if (!/^\d{12}$/.test(String(code)))
            return false;


        let sum = 0;


        for (let i = 0; i < 11; i++) {

            const digit =
                String(code).charCodeAt(i) - 48;


            sum +=
                digit *
                (i % 2 === 0 ? 3 : 1);
        }


        const check =
            (10 - (sum % 10)) % 10;


        return (
            check ===
            String(code).charCodeAt(11) - 48
        );
    };


    /*
     * -----------------------------------------
     * TEXT NORMALIZATION
     * -----------------------------------------
     *
     * Amazon (and some other retailers) wrap
     * label/value pairs in invisible Unicode
     * bidi-control characters, e.g.
     * "UPC" + U+200F + ":" + U+200E + "012345678905"
     * These are not whitespace as far as JS regex
     * \s is concerned, so they silently break any
     * pattern that expects only whitespace/colons
     * between a label and its value. Strip them
     * before matching.
     */

    RetailUPC.stripInvisible = function(text) {

        return String(text || "")
            .replace(
                /[\u200b\u200c\u200d\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,
                ""
            );
    };


    /*
     * -----------------------------------------
     * NEXT_DATA
     * -----------------------------------------
     */

    RetailUPC.getNextData = function(doc) {

        if (!doc)
            return null;


        const el =
            doc.getElementById(
                "__NEXT_DATA__"
            );


        if (!el)
            return null;


        try {

            return JSON.parse(
                el.textContent
            );

        } catch (e) {


            return null;
        }
    };


    /*
     * -----------------------------------------
     * SITE
     * -----------------------------------------
     */

    RetailUPC.getSite = function(host) {

        host =
            String(host || "")
            .toLowerCase();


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
    };


    /*
     * -----------------------------------------
     * BEST BUY
     * -----------------------------------------
     */

    RetailUPC.findBestBuyUPC = function(html) {

        if (!html)
            return null;


        /*
         * -----------------------------------------
         * BEST BUY
         * Find the actual ProductSpecification
         * where displayName = "UPC"
         * -----------------------------------------
         */

        const patterns = [

            /"displayName"\s*:\s*"UPC"\s*,\s*"value"\s*:\s*"(\d{12})"/gi,

            /"value"\s*:\s*"(\d{12})"\s*,\s*"__typename"\s*:\s*"ProductSpecification"/gi

        ];


        for (
            const regex of patterns
        ) {

            let match;


            while (
                (match = regex.exec(html))
            ) {

                const code =
                    match[1];


                if (
                    RetailUPC.isValidUPC(
                        code
                    )
                ) {


                    return code;
                }
            }
        }


        return null;
    };

    /*
     * -----------------------------------------
     * FRONTIER CO-OP
     * -----------------------------------------
     */

    RetailUPC.extractFrontier = function(doc) {


        if (!doc)
            return null;


        /*
         * -----------------------------------------
         * METHOD 1
         * EXPLICIT UPC LABELS IN HTML
         * -----------------------------------------
         */

        const html =
            doc.documentElement ?
            doc.documentElement.innerHTML :
            "";


        if (html) {

            const patterns = [

                /(?:UPC|UPC\s*Code|UPCCode)\s*[:#=]?\s*(?:<\/?[^>]+>\s*){0,5}(\d{12})/gi,

                /(?:UPC|UPC\s*Code|UPCCode)[^0-9]{0,150}(\d{12})/gi

            ];


            for (
                const regex of patterns
            ) {

                regex.lastIndex = 0;


                let match;


                while (
                    (match = regex.exec(html))
                ) {

                    const code =
                        match[1];


                    if (
                        RetailUPC.isValidUPC(
                            code
                        )
                    ) {


                        return code;
                    }
                }
            }
        }


        /*
         * -----------------------------------------
         * METHOD 2
         * JSON-LD
         * -----------------------------------------
         */

        const jsonLd =
            doc.querySelectorAll(
                'script[type="application/ld+json"]'
            );


        for (
            const script of jsonLd
        ) {

            const text =
                script.textContent || "";


            if (!text)
                continue;


            try {

                const data =
                    JSON.parse(text);


                const objects =
                    Array.isArray(data) ?
                    data : [data];


                for (
                    const obj of objects
                ) {

                    if (
                        !obj ||
                        typeof obj !== "object"
                    )
                        continue;


                    const candidates = [

                        obj.gtin12,

                        obj.gtin,

                        obj.upc,

                        obj.barcode

                    ];


                    for (
                        const value of candidates
                    ) {

                        if (
                            value === null ||
                            value === undefined
                        )
                            continue;


                        const code =
                            String(value)
                            .replace(
                                /\D/g,
                                ""
                            );


                        if (
                            code.length === 12 &&
                            RetailUPC.isValidUPC(
                                code
                            )
                        ) {


                            return code;
                        }
                    }
                }

            } catch (e) {

                // Continue searching.

            }
        }


        /*
         * -----------------------------------------
         * METHOD 3
         * META / DATA ATTRIBUTES
         * -----------------------------------------
         */

        const elements =
            doc.querySelectorAll(
                "[data-upc], [data-gtin], [itemprop='gtin12'], [itemprop='gtin13'], [itemprop='gtin14']"
            );


        for (
            const el of elements
        ) {

            const values = [

                el.getAttribute("data-upc"),

                el.getAttribute("data-gtin"),

                el.getAttribute("content"),

                el.textContent

            ];


            for (
                const value of values
            ) {

                if (!value)
                    continue;


                const matches =
                    String(value).match(
                        /\b\d{12}\b/g
                    );


                if (!matches)
                    continue;


                for (
                    const code of matches
                ) {

                    if (
                        RetailUPC.isValidUPC(
                            code
                        )
                    ) {


                        return code;
                    }
                }
            }
        }


        /*
         * -----------------------------------------
         * METHOD 4
         * VISIBLE UPC LABEL
         * -----------------------------------------
         */

        const body =
            doc.body;


        if (body) {

            const nodes =
                body.querySelectorAll(
                    "div, li, span, p, td, dt, dd"
                );


            for (
                const node of nodes
            ) {

                const text =
                    (node.textContent || "")
                    .replace(
                        /\s+/g,
                        " "
                    )
                    .trim();


                if (!text)
                    continue;


                if (
                    text.length > 300
                )
                    continue;


                if (
                    !/\bUPC\b/i.test(
                        text
                    )
                )
                    continue;


                const matches =
                    text.match(
                        /\b\d{12}\b/g
                    );


                if (!matches)
                    continue;


                for (
                    const code of matches
                ) {

                    if (
                        RetailUPC.isValidUPC(
                            code
                        )
                    ) {


                        return code;
                    }
                }
            }
        }


        return null;
    };

    /*
     * -----------------------------------------
     * WALMART
     * -----------------------------------------
     */

    RetailUPC.extractWalmart = function(doc) {


        const next =
            RetailUPC.getNextData(
                doc
            );


        if (next) {

            const found =
                findWalmartUPC(
                    next,
                    0
                );

            const scriptUPC =
                findWalmartUPCInScripts(
                    doc
                );


            if (scriptUPC) {

                return scriptUPC;
            }

            if (found) {


                return found;
            }
        }


        /*
         * NEXT_DATA text fallback.
         */

        const script =
            doc.getElementById(
                "__NEXT_DATA__"
            );


        if (script) {

            const text =
                script.textContent || "";


            const regex =
                /\b\d{12}\b/g;


            let match;


            while (
                (match =
                    regex.exec(text))
            ) {

                const code =
                    match[0];


                if (
                    RetailUPC.isValidUPC(
                        code
                    )
                ) {


                    return code;
                }
            }
        }


        return null;
    };


    /*
     * -----------------------------------------
     * WALMART NEXT_DATA SEARCH
     * -----------------------------------------
     */

    function findWalmartUPC(
        obj,
        depth
    ) {

        depth =
            depth || 0;


        if (
            !obj ||
            typeof obj !== "object" ||
            depth > 20
        ) {

            return null;
        }


        /*
         * First inspect fields whose names
         * contain UPC / GTIN / BARCODE.
         */

        for (
            const key of Object.keys(obj)
        ) {

            const value =
                obj[key];


            if (
                !/(upc|gtin|barcode)/i.test(
                    key
                )
            ) {

                continue;
            }


            if (
                typeof value !== "string" &&
                typeof value !== "number"
            ) {

                continue;
            }


            const code =
                String(value)
                .replace(
                    /\D/g,
                    ""
                );


            if (
                code.length === 12 &&
                RetailUPC.isValidUPC(
                    code
                )
            ) {


                return code;
            }
        }


        /*
         * Recurse.
         */

        for (
            const key of Object.keys(obj)
        ) {

            const value =
                obj[key];


            if (
                value &&
                typeof value === "object"
            ) {

                const found =
                    findWalmartUPC(
                        value,
                        depth + 1
                    );


                if (found)
                    return found;
            }
        }


        return null;
    }


    function findWalmartUPCInScripts(doc) {

        const scripts =
            doc.querySelectorAll("script");

        for (
            const script of scripts
        ) {

            const text =
                script.textContent || "";

            if (!text)
                continue;


            /*
             * Skip scripts that have nothing
             * to do with product identifiers.
             */

            if (
                !/(upc|gtin|barcode)/i.test(
                    text
                )
            ) {

                continue;
            }


            /*
             * Look only around likely field names.
             */

            const regex =
                /"(?:upc|upcCode|productUpc|productUPC|gtin|gtin12|gtin14|barcode|barcodeValue)"\s*:\s*"?(\d{12,14})"?/gi;


            let match;


            while (
                (match =
                    regex.exec(text))
            ) {

                const raw =
                    match[1];


                /*
                 * UPC-A.
                 */

                if (
                    raw.length === 12 &&
                    RetailUPC.isValidUPC(
                        raw
                    )
                ) {


                    return raw;
                }
            }
        }


        return null;
    }
    /*
     * -----------------------------------------
     * TARGET
     * -----------------------------------------
     */

    RetailUPC.extractTarget = function(
        doc,
        url
    ) {


        const scripts =
            doc.querySelectorAll(
                "script"
            );


        const regex =
            /\b\d{12}\b/g;


        /*
         * Search scripts.
         */

        for (
            const script of scripts
        ) {

            const text =
                script.textContent;


            if (!text)
                continue;


            regex.lastIndex = 0;


            let match;


            while (
                (match =
                    regex.exec(text))
            ) {

                const code =
                    match[0];


                if (
                    RetailUPC.isValidUPC(
                        code
                    )
                ) {


                    return code;
                }
            }
        }


        /*
         * Body fallback.
         */

        const body =
            doc.body;


        if (!body)
            return null;


        const text =
            body.textContent || "";


        regex.lastIndex = 0;


        let match;


        while (
            (match =
                regex.exec(text))
        ) {

            const code =
                match[0];


            if (
                RetailUPC.isValidUPC(
                    code
                )
            ) {


                return code;
            }
        }


        return null;
    };


    /*
     * -----------------------------------------
     * COSTCO
     * -----------------------------------------
     */

    RetailUPC.extractCostco = function(doc) {


        if (!doc)
            return null;


        /*
         * -----------------------------------------
         * METHOD 1
         * JSON-LD PRODUCT DATA
         * -----------------------------------------
         *
         * Costco commonly exposes product information
         * through JSON-LD. Prefer explicit GTIN/UPC
         * fields rather than grabbing arbitrary numbers.
         */

        const jsonLd =
            doc.querySelectorAll(
                'script[type="application/ld+json"]'
            );


        for (
            const script of jsonLd
        ) {

            const text =
                script.textContent || "";


            if (!text)
                continue;


            try {

                const data =
                    JSON.parse(text);


                const objects =
                    Array.isArray(data) ?
                    data : [data];


                for (
                    const obj of objects
                ) {

                    if (
                        !obj ||
                        typeof obj !== "object"
                    ) {

                        continue;
                    }


                    const candidates = [
                        obj.gtin12,
                        obj.gtin,
                        obj.upc,
                        obj.barcode
                    ];


                    for (
                        const value of candidates
                    ) {

                        if (
                            value === null ||
                            value === undefined
                        ) {

                            continue;
                        }


                        const code =
                            String(value)
                            .replace(
                                /\D/g,
                                ""
                            );


                        if (
                            code.length === 12 &&
                            RetailUPC.isValidUPC(
                                code
                            )
                        ) {


                            return code;
                        }
                    }
                }

            } catch (e) {

                /*
                 * Some Costco JSON-LD blocks are
                 * malformed or contain multiple
                 * structures. Continue searching.
                 */

            }
        }


        /*
         * -----------------------------------------
         * METHOD 2
         * EXPLICIT UPC / GTIN FIELDS
         * -----------------------------------------
         *
         * Search the raw HTML for fields whose
         * names explicitly identify the number.
         */

        const scripts =
            doc.querySelectorAll(
                "script"
            );


        const fieldRegexes = [

            /["']gtin12["']\s*:\s*["'](\d{12})["']/gi,

            /["']gtin["']\s*:\s*["'](\d{12})["']/gi,

            /["']upc["']\s*:\s*["'](\d{12})["']/gi,

            /["']barcode["']\s*:\s*["'](\d{12})["']/gi,

            /["']UPC["']\s*:\s*["'](\d{12})["']/g,

            /["']UPCCode["']\s*:\s*["'](\d{12})["']/gi,

            /["']upcCode["']\s*:\s*["'](\d{12})["']/gi

        ];


        for (
            const script of scripts
        ) {

            const text =
                script.textContent || "";


            if (!text)
                continue;


            for (
                const regex of fieldRegexes
            ) {

                regex.lastIndex = 0;


                let match;


                while (
                    (match =
                        regex.exec(text))
                ) {

                    const code =
                        match[1];


                    if (
                        RetailUPC.isValidUPC(
                            code
                        )
                    ) {


                        return code;
                    }
                }
            }
        }


        /*
         * -----------------------------------------
         * METHOD 3
         * PRODUCT DATA NEAR UPC / GTIN
         * -----------------------------------------
         *
         * Look for an explicit label followed
         * closely by a 12-digit number.
         */

        const combinedText =
            Array.from(
                scripts
            )
            .map(
                script =>
                script.textContent || ""
            )
            .join("\n");


        const labeledRegexes = [

            /(?:UPC|UPC\s*Code|UPCCode|GTIN)\s*["']?\s*[:=]\s*["']?(\d{12})/gi,

            /(?:UPC|UPC\s*Code|UPCCode|GTIN)[^0-9]{0,80}(\d{12})/gi

        ];


        for (
            const regex of labeledRegexes
        ) {

            regex.lastIndex = 0;


            let match;


            while (
                (match =
                    regex.exec(combinedText))
            ) {

                const code =
                    match[1];


                if (
                    RetailUPC.isValidUPC(
                        code
                    )
                ) {


                    return code;
                }
            }
        }


        /*
         * -----------------------------------------
         * METHOD 4
         * VISIBLE PRODUCT PAGE
         * -----------------------------------------
         *
         * Only accept a number when it is close
         * to an explicit UPC/GTIN label.
         */

        const body =
            doc.body;


        if (body) {

            const elements =
                body.querySelectorAll(
                    "div, li, span, p, td"
                );


            for (
                const el of elements
            ) {

                const text =
                    (el.textContent || "")
                    .trim();


                if (
                    !text ||
                    text.length > 250
                ) {

                    continue;
                }


                if (
                    !/(?:UPC|UPC\s*Code|GTIN)/i.test(
                        text
                    )
                ) {

                    continue;
                }


                const matches =
                    text.match(
                        /\b\d{12}\b/g
                    );


                if (!matches)
                    continue;


                for (
                    const code of matches
                ) {

                    if (
                        RetailUPC.isValidUPC(
                            code
                        )
                    ) {


                        return code;
                    }
                }
            }
        }


        return null;
    };


    /*
     * -----------------------------------------
     * HOME DEPOT
     * -----------------------------------------
     */

    RetailUPC.extractHomeDepot = function(doc) {


        const regex =
            /\b\d{12}\b/g;


        const scripts =
            doc.querySelectorAll(
                "script"
            );


        /*
         * Scripts first.
         */

        for (
            const script of scripts
        ) {

            const text =
                script.textContent;


            if (!text)
                continue;


            regex.lastIndex = 0;


            let match;


            while (
                (match =
                    regex.exec(text))
            ) {

                const code =
                    match[0];


                if (
                    RetailUPC.isValidUPC(
                        code
                    )
                ) {


                    return code;
                }
            }
        }


        /*
         * Body fallback.
         */

        const body =
            doc.body;


        if (!body)
            return null;


        const text =
            body.textContent || "";


        regex.lastIndex = 0;


        let match;


        while (
            (match =
                regex.exec(text))
        ) {

            const code =
                match[0];


            if (
                RetailUPC.isValidUPC(
                    code
                )
            ) {


                return code;
            }
        }


        return null;
    };


    /*
     * -----------------------------------------
     * LOWE'S
     * -----------------------------------------
     */

    RetailUPC.extractLowes = function(doc) {


        const scripts =
            doc.querySelectorAll(
                "script"
            );


        /*
         * METHOD 1:
         * Main barcode.
         */

        const barcodeRegex =
            /"barcode"\s*:\s*"(\d{12})"/g;


        for (
            const script of scripts
        ) {

            const text =
                script.textContent;


            if (!text)
                continue;


            barcodeRegex.lastIndex = 0;


            let match;


            while (
                (match =
                    barcodeRegex.exec(text))
            ) {

                const code =
                    match[1];


                if (
                    RetailUPC.isValidUPC(
                        code
                    )
                ) {


                    return code;
                }
            }
        }


        /*
         * METHOD 2:
         * Consumer-unit EACH barcode.
         */

        const consumerBarcodeRegex =
            /"code"\s*:\s*"(\d{12})"[^}]*?"hierarchyLevel"\s*:\s*"EACH"[^}]*?"consumerUnit"\s*:\s*"true"/g;


        for (
            const script of scripts
        ) {

            const text =
                script.textContent;


            if (!text)
                continue;


            consumerBarcodeRegex.lastIndex = 0;


            let match;


            while (
                (match =
                    consumerBarcodeRegex.exec(text))
            ) {

                const code =
                    match[1];


                if (
                    RetailUPC.isValidUPC(
                        code
                    )
                ) {


                    return code;
                }
            }
        }


        /*
         * METHOD 3:
         * Generic script search.
         */

        const genericRegex =
            /\b\d{12}\b/g;


        for (
            const script of scripts
        ) {

            const text =
                script.textContent;


            if (!text)
                continue;


            genericRegex.lastIndex = 0;


            let match;


            while (
                (match =
                    genericRegex.exec(text))
            ) {

                const code =
                    match[0];


                if (
                    RetailUPC.isValidUPC(
                        code
                    )
                ) {


                    return code;
                }
            }
        }


        /*
         * METHOD 4:
         * Body fallback.
         */

        const body =
            doc.body;


        if (body) {

            const text =
                body.textContent || "";


            genericRegex.lastIndex = 0;


            let match;


            while (
                (match =
                    genericRegex.exec(text))
            ) {

                const code =
                    match[0];


                if (
                    RetailUPC.isValidUPC(
                        code
                    )
                ) {


                    return code;
                }
            }
        }


        return null;
    };

    /*
 * -----------------------------------------
 * AMAZON
 * -----------------------------------------
 *
 * Attempts to find a valid UPC-A on Amazon
 * product pages.
 *
 * Priority:
 * 1. Explicit UPC / GTIN fields
 * 2. Amazon product-detail containers
 * 3. JSON-LD structured data
 * 4. Amazon page HTML
 * 5. Visible page text
 */

/*
 * -----------------------------------------
 * AMAZON UPC EXTRACTION
 * -----------------------------------------
 */

/*
 * -----------------------------------------
 * AMAZON UPC EXTRACTION
 * -----------------------------------------
 */

RetailUPC.extractAmazon = function(doc) {

    if (!doc)
        return null;


    /*
     * -----------------------------------------
     * HELPER
     * -----------------------------------------
 */

    function valid(value) {

        if (
            value === null ||
            value === undefined
        ) {

            return null;
        }


        const code =
            String(value)
                .replace(/\D/g, "");


        if (
            code.length !== 12
        ) {

            return null;
        }


        if (
            typeof RetailUPC.isValidUPC === "function" &&
            RetailUPC.isValidUPC(code)
        ) {

            return code;
        }


        return null;
    }


    /*
     * -----------------------------------------
     * HELPER
     * SEARCH TEXT FOR LABELED UPC
     * -----------------------------------------
 */

    function findLabeledUPC(text) {

        if (!text)
            return null;


        text =
            RetailUPC.stripInvisible(
                String(text)
            )
            .replace(/\s+/g, " ");


        /*
         * Keep the search window reasonably small
         * so unrelated numbers elsewhere on the
         * page aren't accidentally selected.
         */

        const patterns = [

            /(?:UPC\s*Code|UPCCode|UPC)\s*[:=\-]?\s*(?:["']|&quot;)?\s*(\d{12})/gi,

            /(?:UPC\s*Code|UPCCode|UPC)[^0-9]{0,100}(\d{12})/gi,

            /(?:GTIN-12|GTIN12|GTIN)\s*[:=\-]?\s*(?:["']|&quot;)?\s*(\d{12})/gi,

            /(?:GTIN-12|GTIN12|GTIN)[^0-9]{0,100}(\d{12})/gi

        ];


        for (
            const regex of patterns
        ) {

            regex.lastIndex = 0;

            let match;


            while (
                (match = regex.exec(text))
            ) {

                const code =
                    valid(match[1]);


                if (code)
                    return code;
            }
        }


        return null;
    }


    /*
     * -----------------------------------------
     * METHOD 1
     * ALL SCRIPT DATA
     * -----------------------------------------
     *
     * Amazon frequently stores product metadata
     * in JavaScript rather than visible HTML.
     */

    const scripts =
        doc.querySelectorAll("script");


    const explicitPatterns = [

        /["'](?:upc|upcCode|productUPC|productUpc|product_upc|itemUPC|itemUpc|item_upc|gtin12|gtin)["']\s*:\s*["']?(\d{12})/gi,

        /(?:upc|upcCode|productUPC|productUpc|product_upc|itemUPC|itemUpc|item_upc|gtin12|gtin)\s*[:=]\s*["']?(\d{12})/gi,

        /(?:UPC|UPC\s*Code|UPCCode)\s*[:=]\s*["']?(\d{12})/gi,

        /(?:GTIN-12|GTIN12|GTIN)\s*[:=]\s*["']?(\d{12})/gi

    ];


    for (
        const script of scripts
    ) {

        const text =
            script.textContent || "";


        if (!text)
            continue;


        /*
         * First use highly specific patterns.
         */

        for (
            const regex of explicitPatterns
        ) {

            regex.lastIndex = 0;

            let match;


            while (
                (match = regex.exec(text))
            ) {

                const code =
                    valid(match[1]);


                if (code)
                    return code;
            }
        }


        /*
         * Then look for labeled UPC/GTIN text
         * inside the script.
         */

        const labeled =
            findLabeledUPC(text);


        if (labeled)
            return labeled;
    }


    /*
     * -----------------------------------------
     * METHOD 2
     * AMAZON DETAIL TABLES
     * -----------------------------------------
 */

    const detailSelectors = [

        "#productDetails_detailBullets_sections1 tr",

        "#productDetails tr",

        "#prodDetails tr",

        "#technicalSpecifications_feature_div tr",

        "#productOverview_feature_div tr",

        "#detailBullets_feature_div li",

        "#detailBulletsWrapper_feature_div li",

        "#productFactsDesktopExpander tr",

        "#poExpander tr",

        ".product-facts-detail",

        '[class*="product-facts"]'

    ];


    for (
        const selector of detailSelectors
    ) {

        const rows =
            doc.querySelectorAll(
                selector
            );


        for (
            const row of rows
        ) {

            const text =
                row.textContent || "";


            const code =
                findLabeledUPC(
                    text
                );


            if (code)
                return code;
        }
    }


    /*
     * -----------------------------------------
     * METHOD 3
     * INDIVIDUAL TABLE CELLS / LABEL-VALUE
     * -----------------------------------------
     *
     * Handles:
     *
     * <th>UPC</th>
     * <td>012345678905</td>
     *
     * even when the text is separated.
     */

    const labels =
        doc.querySelectorAll(
            "th, dt, td, div, span, li"
        );


    for (
        const label of labels
    ) {

        const labelText =
            RetailUPC.stripInvisible(
                label.textContent || ""
            )
            .replace(/\s+/g, " ")
            .trim();


        if (
            !/^(?:UPC(?:\s*Code)?|GTIN(?:-12)?)\s*:?\s*$/i
                .test(labelText)
        ) {

            continue;
        }


        /*
         * Same element.
         */

        let code =
            valid(
                labelText.match(
                    /\d{12}/
                )?.[0]
            );


        if (code)
            return code;


        /*
         * Next sibling.
         */

        let sibling =
            label.nextElementSibling;


        if (sibling) {

            code =
                valid(
                    sibling.textContent
                );


            if (code)
                return code;
        }


        /*
         * Parent row.
         */

        const parent =
            label.parentElement;


        if (parent) {

            code =
                findLabeledUPC(
                    parent.textContent
                );


            if (code)
                return code;
        }
    }


    /*
     * -----------------------------------------
     * METHOD 4
     * JSON-LD
     * -----------------------------------------
 */

    const jsonLd =
        doc.querySelectorAll(
            'script[type="application/ld+json"]'
        );


    for (
        const script of jsonLd
    ) {

        const text =
            script.textContent || "";


        if (!text)
            continue;


        try {

            const data =
                JSON.parse(text);


            const objects = [];


            function collect(obj) {

                if (!obj)
                    return;


                if (
                    Array.isArray(obj)
                ) {

                    for (
                        const item of obj
                    ) {

                        collect(item);
                    }

                    return;
                }


                if (
                    typeof obj !== "object"
                ) {

                    return;
                }


                objects.push(obj);


                /*
                 * Handle @graph.
                 */

                if (
                    Array.isArray(obj["@graph"])
                ) {

                    collect(
                        obj["@graph"]
                    );
                }
            }


            collect(data);


            for (
                const obj of objects
            ) {

                const candidates = [

                    obj.gtin12,

                    obj.gtin,

                    obj.gtin13,

                    obj.gtin14,

                    obj.upc,

                    obj.barcode,

                    obj.productID,

                    obj.productId

                ];


                for (
                    const value of candidates
                ) {

                    const code =
                        valid(value);


                    if (code)
                        return code;
                }
            }

        } catch {

            /*
             * Ignore malformed JSON.
             */

        }
    }


    /*
     * -----------------------------------------
     * METHOD 5
     * META TAGS
     * -----------------------------------------
 */

    const metas =
        doc.querySelectorAll(
            "meta"
        );


    for (
        const meta of metas
    ) {

        const content =
            meta.getAttribute(
                "content"
            ) || "";


        const name =
            (
                meta.getAttribute("name") ||
                meta.getAttribute("property") ||
                meta.getAttribute("itemprop") ||
                ""
            ).toLowerCase();


        if (
            /upc|gtin|barcode|productid/.test(name)
        ) {

            const code =
                valid(content);


            if (code)
                return code;
        }
    }


    /*
     * -----------------------------------------
     * METHOD 6
     * DATA ATTRIBUTES
     * -----------------------------------------
 */

    const dataElements =
        doc.querySelectorAll(
            "[data-upc], " +
            "[data-upccode], " +
            "[data-gtin], " +
            "[data-gtin12], " +
            "[data-barcode], " +
            "[data-product-upc]"
        );


    for (
        const element of dataElements
    ) {

        const attributes = [

            "data-upc",

            "data-upccode",

            "data-gtin",

            "data-gtin12",

            "data-barcode",

            "data-product-upc"

        ];


        for (
            const attr of attributes
        ) {

            const value =
                element.getAttribute(
                    attr
                );


            const code =
                valid(value);


            if (code)
                return code;
        }
    }


    /*
     * -----------------------------------------
     * METHOD 7
     * TARGETED RAW HTML
     * -----------------------------------------
     *
     * Search the major Amazon product-detail
     * sections directly.
     */

    const detailContainers =
        doc.querySelectorAll(
            "#productDetails, " +
            "#prodDetails, " +
            "#technicalSpecifications_feature_div, " +
            "#productOverview_feature_div, " +
            "#detailBullets_feature_div, " +
            "#detailBulletsWrapper_feature_div, " +
            "#productFactsDesktopExpander, " +
            "#poExpander"
        );


    for (
        const container of detailContainers
    ) {

        const html =
            container.innerHTML || "";


        const code =
            findLabeledUPC(
                html
            );


        if (code)
            return code;


        /*
         * Allow HTML tags between label and
         * number.
         */

        const regex =
            /(?:UPC\s*Code|UPCCode|UPC|GTIN-12|GTIN12|GTIN)[^0-9]{0,500}(\d{12})/gi;


        regex.lastIndex = 0;

        let match;


        while (
            (match = regex.exec(html))
        ) {

            const candidate =
                valid(match[1]);


            if (candidate)
                return candidate;
        }
    }


    /*
     * -----------------------------------------
     * METHOD 8
     * WHOLE-DOCUMENT LABELED SEARCH
     * -----------------------------------------
     *
     * This is intentionally near the END.
     * It is more expensive, but catches Amazon
     * layouts that don't use the standard detail
     * containers.
     */

    const bodyText =
        doc.body?.textContent || "";


    const bodyCode =
        findLabeledUPC(
            bodyText
        );


    if (bodyCode)
        return bodyCode;


    /*
     * -----------------------------------------
     * METHOD 9
     * WHOLE HTML LABELED SEARCH
     * -----------------------------------------
     *
     * Last resort only.
     *
     * We still require an UPC/GTIN label so we
     * don't randomly select an Amazon order ID,
     * ASIN-related number, price, etc.
     */

    const html =
        doc.documentElement?.innerHTML || "";


    if (html) {

        const patterns = [

            /(?:UPC\s*Code|UPCCode|UPC|GTIN-12|GTIN12|GTIN)[^0-9]{0,1000}(\d{12})/gi,

            /(?:UPC\s*Code|UPCCode|UPC|GTIN-12|GTIN12|GTIN)[\s\S]{0,1500}?(\d{12})/gi

        ];


        for (
            const regex of patterns
        ) {

            regex.lastIndex = 0;

            let match;


            while (
                (match = regex.exec(html))
            ) {

                const code =
                    valid(match[1]);


                if (code)
                    return code;
            }
        }
    }


    /*
     * -----------------------------------------
     * NO UPC FOUND
     * -----------------------------------------
 */

    return null;
};
    /*
     * -----------------------------------------
     * GENERIC EXTRACT
     * -----------------------------------------
     */

    RetailUPC.extract = function(
        site,
        data,
        url
    ) {

        switch (site) {

            case "walmart":

                return RetailUPC.extractWalmart(
                    data
                );


            case "target":

                return RetailUPC.extractTarget(
                    data,
                    url
                );


            case "bestbuy":

                /*
                 * Best Buy normally passes HTML
                 * into findBestBuyUPC().
                 */

                if (typeof data === "string") {

                    return RetailUPC.findBestBuyUPC(
                        data
                    );
                }


                return null;


            case "costco":

                return RetailUPC.extractCostco(
                    data
                );


            case "homedepot":

                return RetailUPC.extractHomeDepot(
                    data
                );


            case "lowes":

                return RetailUPC.extractLowes(
                    data
                );


           case "frontiercoop":

    return RetailUPC.extractFrontier(
        data
    );


case "amazon":

    return RetailUPC.extractAmazon(
        data
    );


default:


            

                return null;
        }
    };


    /*
     * -----------------------------------------
     * EXPORT
     * -----------------------------------------
     */

    window.RetailUPC =
        RetailUPC;


})();