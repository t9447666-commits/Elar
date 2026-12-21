<?
require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/header.php");
$APPLICATION->SetPageProperty("HIDE_LEFT_BLOCK", "Y");
$APPLICATION->SetTitle("Главная");
// Import Montserrat for the new block
$APPLICATION->SetAdditionalCSS("https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600&display=swap");

?>

<section class="advantages drag-block" data-order="31">
    <div class="second__container _flex">
        <div class="advantage__block">
            <img src="<?= SITE_TEMPLATE_PATH ?>/images/Union.svg" alt="advanteg" class="advantage__block_img">
            <h3 class="advantage__block__info">Быстрая доставка</h3>
        </div>
        <div class="advantage__block">
            <img src="<?= SITE_TEMPLATE_PATH ?>/images/Union (1).svg" alt="advanteg" class="advantage__block_img">
            <h3 class="advantage__block__info">Низкие цены</h3>
        </div>
        <div class="advantage__block">
            <img src="<?= SITE_TEMPLATE_PATH ?>/images/Union (2).svg" alt="advanteg" class="advantage__block_img">
            <h3 class="advantage__block__info">Широкий ассортимент</h3>
        </div>
        <div class="advantage__block">
            <img src="<?= SITE_TEMPLATE_PATH ?>/images/Union (3).svg" alt="advanteg" class="advantage__block_img">
            <h3 class="advantage__block__info">Бонусы и подарки</h3>
        </div>
    </div>
</section>
<div class="container drag-block" data-order="32">
    <style>
        .middle {
            padding: 0 30px;
        }

        .drag-block[data-order="31"] {
            -ms-flex-order: 31;
            order: 31;
        }

        .drag-block[data-order="32"] {
            -ms-flex-order: 32;
            order: 32;
        }

        .middle .container[data-class="big_banner_index_drag"] {
            width: 100%;
            max-width: 100% !important;
        }

        /*ADVANTAGES*/
        ._flex {
            display: flex;
            justify-content: space-between;
        }

        .advantages {
            /* Margin handled by Unified Spacing System */
        }

        .advantage__block {
            max-width: 275px;
            width: 100%;
            height: 140px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            border: 1px solid rgb(254, 111, 0);
            border-radius: 20px;
            background: rgb(255, 255, 255);
            text-align: center;
        }

        .advantage__block_img {

            margin-bottom: 20px;
        }

        .advantage__block__info {
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 600;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: center;
            margin: 0px;
        }

        /*ADVANTAGES*/
        /*BANNER*/
        .second__container {
            max-width: 1190px;
            width: 100%;
            margin: 0 auto;

        }

        .main__sub {
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 600;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: left;
            margin-top: 43px;
        }

        .main__title {
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 32px;
            font-weight: 700;
            line-height: 44px;
            letter-spacing: 2%;
            text-align: left;
            margin-bottom: 20px;
        }

        .main__line {
            width: 100%;
            height: 1px;
            background: rgb(254, 111, 0);
            color: rgb(254, 111, 0);
            border: none;
        }

        .orange__button {
            color: rgb(255, 255, 255);
            font-family: "Open Sans";
            font-size: 18px;
            font-weight: 600;
            line-height: 25px;
            letter-spacing: 2%;
            text-align: left;
            border-radius: 30px;
            background: rgb(254, 111, 0);
            max-width: 220px;
            height: 60px;
            width: 100%;
            line-height: 55px;
            border: none;
            text-align: center;
            display: block;
        }

        .banner {
            height: 100%;
            margin: 0 -15px;
            padding: 91px 0 161px 0;
            background: url(<?= SITE_TEMPLATE_PATH ?>/images/Bg.jpeg);
            background-position: center;
            background-repeat: no-repeat;
            background-size: cover;
            border-radius: 20px;
            /* Margin handled by Unified Spacing System */
            box-sizing: border-box;
        }

        .banner__title {
            color: rgb(255, 255, 255);
            font-family: "Open Sans";
            font-size: 49px;
            font-weight: 700;
            line-height: 67px;
            letter-spacing: 2%;
            text-align: left;
            margin-bottom: 33px;
            margin-top: 0px;
        }

        .banner__subtitle {
            color: rgb(255, 255, 255);
            font-family: "Open Sans";
            font-size: 30px;
            font-weight: 600;
            line-height: 41px;
            letter-spacing: 2%;
            text-align: left;
            margin-bottom: 47px;
            margin-top: 0px;
        }

        /*BANNER*/
        /* Hide the catalog__from that's generated inside catalog section */
        .section-compact-list.catalog-elar+.catalog__from,
        .section-compact-list .catalog__from,
        .catalog-elar~.catalog__from:first-of-type {
            display: none !important;
        }

        /* Show only the catalog__from that's after hurry-buy-section */
        .hurry-buy-section~.catalog__from,
        body>.catalog__from:last-of-type {
            display: flex !important;
        }

        .catalog__from {
            /* Margin handled by Unified Spacing System */
            width: 100%;
            max-width: 1160px;
            border-radius: 20px;
            background: rgb(249, 249, 249);
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 36px 32px;
            box-sizing: border-box;
        }

        /* REMOVED specific margins for .catalog__from here - using Unified System below */

        .catalog__from-text {
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 600;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: left;
        }

        .catalog__from-button {
            max-width: 221px;
            width: 100%;
            height: 60px;
            border-radius: 20px;
            background: rgb(254, 111, 0);
            color: rgb(255, 255, 255);
            font-family: "Open Sans";
            font-size: 18px;
            font-weight: 600;
            line-height: 25px;
            letter-spacing: 2%;
            text-align: left;
            text-align: center;
            border: none;
            cursor: pointer;
        }
    </style>
    <style>
        /* Hurry to Buy Block Styles - Responsive Layout 
           ================================================
           Breakpoints:
           - 1920px+: 4 products, container 1162x467
           - 1024px:  4 products, container 944x440
           - 768px:   3 products, container 705x440
           - 480px:   2 products, container 440x358
           - 320px:   2 products, container 279x276
        */

        .hurry-buy-section {
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 0;
            width: 100%;
            max-width: 1162px;
            /* Margin handled by Unified Spacing System */
            margin: 0 auto;
            position: relative;
            font-family: 'Montserrat', sans-serif;
        }

        /* Container for arrows + cards: 1162px width on 1920px screens */
        .hurry-buy-content {
            display: flex;
            flex-direction: row;
            justify-content: center;
            align-items: center;
            gap: 14px;
            width: 1162px;
            height: 467px;
            box-sizing: border-box;
        }

        .hurry-arrow {
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            width: 40px;
            height: 40px;
            min-width: 40px;
            background: #505050;
            border-radius: 10px;
            cursor: pointer;
            transition: background 0.3s;
            flex-shrink: 0;
        }

        .hurry-arrow:hover {
            background: #3e3e3e;
        }

        .hurry-arrow svg {
            width: 15px;
            height: 15px;
        }

        .hurry-arrow.left svg {
            transform: rotate(180deg);
        }

        .hurry-arrow path {
            fill: #F9F9F9;
        }

        .hurry-arrow.disabled {
            opacity: 0.3;
            cursor: not-allowed;
            pointer-events: none;
        }

        /* Cards container - shows exactly 4 cards on 1920px */
        /* 4 cards x 250px + 3 gaps x 14px = 1000px + 42px = 1042px */
        .hurry-cards-container {
            display: flex;
            gap: 14px;
            overflow: hidden;
            scroll-behavior: smooth;
            scrollbar-width: none;
            /* Width = container - arrows - gaps: 1162 - 40*2 - 14*2 = 1054px */
            width: calc(1162px - 40px - 40px - 14px - 14px);
            flex-shrink: 0;
        }

        .hurry-cards-container::-webkit-scrollbar {
            display: none;
        }

        /* Card Style for 1920px: 4 cards in container 
           Card width = (1054 - 3*14) / 4 = (1054 - 42) / 4 = 253px */
        .hurry-card {
            box-sizing: border-box;
            width: 253px;
            min-width: 253px;
            height: 440px;
            background: #FFFFFF;
            border-radius: 24px;
            border: none;
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 0;
            position: relative;
            flex-shrink: 0;
        }

        .hurry-favorite {
            position: absolute;
            top: 20px;
            right: 20px;
            width: 24px;
            height: 22px;
            cursor: pointer;
            z-index: 10;
            transition: transform 0.2s ease;
        }

        .hurry-favorite:hover {
            transform: scale(1.1);
        }

        .hurry-favorite.added.in path,
        .hurry-favorite.active path {
            fill: #FE6F00 !important;
            stroke: #FE6F00 !important;
        }

        .hurry-favorite:not(.added):not(.in):not(.active) path {
            fill: none !important;
            stroke: #CCCCCC !important;
        }

        .hurry-img-container {
            width: 200px;
            height: 200px;
            margin-top: 15px;
            display: flex;
            justify-content: center;
            align-items: center;
            position: relative;
            cursor: pointer;
            transition: opacity 0.2s ease;
        }

        .hurry-img-container:hover {
            opacity: 0.85;
        }

        .hurry-img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
        }

        .hurry-content {
            display: flex;
            flex-direction: column;
            align-items: center;
            width: 200px;
            margin-top: 0;
            text-align: center;
            flex-grow: 1;
        }

        .hurry-title {
            width: 100%;
            height: 51px;
            font-family: 'Montserrat';
            font-style: normal;
            font-weight: 600;
            font-size: 14px;
            line-height: 17px;
            text-align: center;
            color: #000000;
            overflow: hidden;
            display: -webkit-box;
            -webkit-line-clamp: 3;
            -webkit-box-orient: vertical;
            margin-top: 10px;
            margin-bottom: 10px;
            text-decoration: none;
        }

        .hurry-title:hover {
            color: #FE6F00;
        }

        .hurry-prices {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            margin-bottom: 10px;
            width: 100%;
        }

        .hurry-old-price {
            font-family: 'Montserrat';
            font-style: normal;
            font-weight: 400;
            font-size: 20px;
            line-height: 36px;
            text-decoration-line: line-through;
            color: #4D4D4D;
        }

        .hurry-new-price {
            font-family: 'Montserrat';
            font-style: normal;
            font-weight: 600;
            font-size: 20px;
            line-height: 36px;
            color: #000000;
        }

        .hurry-btn-wrapper {
            width: 100%;
        }

        .hurry-btn {
            display: flex;
            flex-direction: row;
            justify-content: center;
            align-items: center;
            padding: 10px;
            width: 190px;
            height: 57px;
            background: #FE6F00;
            border-radius: 10px;
            text-decoration: none;
            cursor: pointer;
            transition: background 0.2s;
            margin-bottom: 20px;
        }

        .hurry-btn.in-cart {
            background: #4CAF50;
        }

        .hurry-btn.in-cart:hover {
            background: #43A047;
        }

        .hurry-btn:hover {
            background: #e56400;
        }

        .hurry-btn span {
            font-family: 'Montserrat';
            font-style: normal;
            font-weight: 500;
            font-size: 16px;
            line-height: 21px;
            color: #FFFFFF;
        }

        /* ========================================
           1024px breakpoint: 4 products, 944x440
           ======================================== */
        @media (max-width: 1200px) {
            .hurry-buy-section {
                max-width: 944px;
                /* Margin handled by Unified Spacing System */
            }

            .hurry-buy-content {
                width: 944px;
                height: 440px;
                gap: 10px;
            }

            /* Cards container: 944 - 40*2 - 10*2 = 844px 
               4 cards, 3 gaps of 12px: (844 - 36) / 4 = 202px per card */
            .hurry-cards-container {
                width: 844px;
                gap: 12px;
            }

            .hurry-card {
                width: 202px;
                min-width: 202px;
                height: 420px;
            }

            .hurry-img-container {
                width: 170px;
                height: 180px;
                margin-top: 12px;
            }

            .hurry-content {
                width: 180px;
            }

            .hurry-btn {
                width: 170px;
                height: 52px;
            }
        }

        /* ========================================
           768px breakpoint: 3 products, 705x440
           ======================================== */
        @media (max-width: 1023px) {
            .hurry-buy-section {
                max-width: 705px;
                /* Margin handled by Unified Spacing System */
            }

            .hurry-buy-content {
                width: 705px;
                height: 440px;
                gap: 8px;
            }

            /* Cards container: 705 - 40*2 - 8*2 = 609px
               3 cards, 2 gaps of 10px: (609 - 20) / 3 = 196px per card */
            .hurry-cards-container {
                width: 609px;
                gap: 10px;
            }

            .hurry-card {
                width: 196px;
                min-width: 196px;
                height: 420px;
            }

            .hurry-img-container {
                width: 165px;
                height: 175px;
                margin-top: 12px;
            }

            .hurry-content {
                width: 175px;
            }

            .hurry-btn {
                width: 165px;
                height: 50px;
            }
        }

        /* ========================================
           480px breakpoint: 2 products, 440x358
           ======================================== */
        @media (max-width: 767px) {
            .hurry-buy-section {
                max-width: 440px;
                /* Margin handled by Unified Spacing System */
                padding: 0 5px;
            }

            .hurry-buy-content {
                width: 440px;
                height: 358px;
                gap: 0;
                justify-content: center;
            }

            /* Hide arrows on mobile - use swipe */
            .hurry-arrow {
                display: none;
            }

            /* Cards container takes full width: 440px
               2 cards, 1 gap of 10px: (440 - 10) / 2 = 215px per card */
            .hurry-cards-container {
                width: 440px;
                gap: 10px;
                overflow-x: auto;
                -webkit-overflow-scrolling: touch;
            }

            .hurry-card {
                width: 215px;
                min-width: 215px;
                height: 340px;
            }

            .hurry-img-container {
                width: 180px;
                height: 150px;
                margin-top: 10px;
            }

            .hurry-content {
                width: 190px;
            }

            .hurry-title {
                font-size: 13px;
                line-height: 16px;
                height: 48px;
                margin-top: 10px;
                margin-bottom: 8px;
            }

            .hurry-prices {
                margin-bottom: 8px;
                gap: 8px;
            }

            .hurry-old-price,
            .hurry-new-price {
                font-size: 16px;
                line-height: 28px;
            }

            .hurry-btn {
                width: 165px;
                height: 45px;
                padding: 10px;
                margin-bottom: 12px;
            }

            .hurry-btn span {
                font-size: 15px;
            }

            .hurry-favorite {
                top: 12px;
                right: 12px;
            }
        }

        /* ========================================
           320px breakpoint: 2 products, 279x276
           ======================================== */
        @media (max-width: 479px) {
            .hurry-buy-section {
                max-width: 279px;
                /* Margin handled by Unified Spacing System */
                padding: 0;
            }

            .hurry-buy-content {
                width: 279px;
                height: 276px;
                gap: 0;
            }

            /* Cards container: 279px
               2 cards, 1 gap of 9px: (279 - 9) / 2 = 135px per card */
            .hurry-cards-container {
                width: 279px;
                gap: 9px;
            }

            .hurry-card {
                width: 135px;
                min-width: 135px;
                height: 260px;
                border-radius: 16px;
            }

            .hurry-img-container {
                width: 115px;
                height: 100px;
                margin-top: 8px;
            }

            .hurry-content {
                width: 120px;
            }

            .hurry-title {
                font-size: 11px;
                line-height: 14px;
                height: 42px;
                margin-top: 8px;
                margin-bottom: 5px;
            }

            .hurry-prices {
                margin-bottom: 5px;
                gap: 6px;
                flex-wrap: wrap;
                justify-content: center;
            }

            .hurry-old-price,
            .hurry-new-price {
                font-size: 13px;
                line-height: 22px;
            }

            .hurry-btn {
                width: 110px;
                height: 36px;
                padding: 8px;
                margin-bottom: 8px;
                border-radius: 8px;
            }

            .hurry-btn span {
                font-size: 12px;
                line-height: 16px;
            }

            .hurry-favorite {
                top: 8px;
                right: 8px;
                width: 20px;
                height: 18px;
            }

            .hurry-favorite svg {
                width: 20px;
                height: 18px;
            }
        }

        /* ---------------------------------------------------- */
        /* UNIFIED SECTION SPACING SYSTEM                       */
        /* ---------------------------------------------------- */
        /* 
           Standardized vertical gaps for all major page blocks.
           Using !important on mobile queries to override any 
           lingering inline styles or specific legacy classes.
        */

        .banner,
        .hurry-buy-section,
        .catalog__from,
        .promotions-block,
        .company-content,
        .sclad-content,
        .catalog-elar,
        .maxwidth-theme.logo-row.flex-title {
            margin-top: 0px;
        }

        /* Standard Spacing specifically for Advantages block */
        .advantages {
            margin-top: 48px;
        }

        /* Special case: Catalog title shouldn't have top padding */
        .maxwidth-theme.logo-row.flex-title {
            padding-top: 0 !important;
            padding-bottom: 0 !important;
            margin-bottom: 0 !important;
        }

        /* REMOVE SPACING between Catalog and Hurry to Buy */
        .section-compact-list,
        .catalog-elar {
            margin-bottom: 0 !important;
            padding-bottom: 0 !important;
        }

        .hurry-buy-section {
            margin-top: 0 !important;
            padding-top: 0 !important;
        }

        /* Sclad content adjustment */
        .sclad-content {
            padding-top: 15px !important;
        }

        /* Tablet Landscape / Laptop */
        @media (max-width: 1200px) {

            .banner,
            .hurry-buy-section,
            .catalog__from,
            .promotions-block,
            .company-content,
            .sclad-content,
            .catalog-elar,
            .maxwidth-theme.logo-row.flex-title {
                margin-top: 0px;
            }

            .advantages {
                margin-top: 35px;
            }
        }

        /* Tablet Portrait */
        @media (max-width: 1024px) {

            .banner,
            .hurry-buy-section,
            .catalog__from,
            .promotions-block,
            .company-content,
            .sclad-content,
            .catalog-elar,
            .maxwidth-theme.logo-row.flex-title {
                margin-top: 0px;
            }

            .advantages {
                margin-top: 25px;
            }
        }

        /* Mobile */
        @media (max-width: 768px) {

            .banner,
            .hurry-buy-section,
            .catalog__from,
            .promotions-block,
            .company-content,
            .sclad-content,
            .catalog-elar,
            .maxwidth-theme.logo-row.flex-title {
                margin-top: 0px;
            }

            .advantages {
                margin-top: 20px;
            }
        }

        /* Small Mobile */
        @media (max-width: 480px) {

            .banner,
            .hurry-buy-section,
            .catalog__from,
            .promotions-block,
            .company-content,
            .sclad-content,
            .catalog-elar,
            .maxwidth-theme.logo-row.flex-title {
                margin-top: 0px;
            }

            .advantages {
                margin-top: 15px;
            }
        }
    </style>



    <script>

    </script>
    <script>
        document.addEventListener('DOMContentLoaded', function () {
            const container = document.querySelector('.hurry-cards-container');
            const section = document.querySelector('.hurry-buy-content');

            if (container && section) {
                const leftArrow = section.querySelector('.hurry-arrow.left');
                const rightArrow = section.querySelector('.hurry-arrow.right');

                // Function to update arrow states based on scroll position
                function updateArrowStates() {
                    if (!container || !leftArrow || !rightArrow) return;

                    const scrollLeft = container.scrollLeft;
                    const maxScroll = container.scrollWidth - container.clientWidth;

                    // Left arrow: disabled if at the start
                    if (scrollLeft <= 1) {
                        leftArrow.classList.add('disabled');
                    } else {
                        leftArrow.classList.remove('disabled');
                    }

                    // Right arrow: disabled if at the end
                    if (scrollLeft >= maxScroll - 1) {
                        rightArrow.classList.add('disabled');
                    } else {
                        rightArrow.classList.remove('disabled');
                    }
                }

                // Initial state
                updateArrowStates();

                // Update on scroll
                container.addEventListener('scroll', updateArrowStates);

                // Update on window resize
                window.addEventListener('resize', updateArrowStates);

                // Function to calculate scroll amount based on card width + gap
                function getScrollAmount() {
                    const firstCard = container.querySelector('.hurry-card');
                    if (!firstCard) return 270; // Fallback

                    const cardStyle = window.getComputedStyle(firstCard);
                    const cardWidth = firstCard.offsetWidth;

                    const containerStyle = window.getComputedStyle(container);
                    const gap = parseFloat(containerStyle.gap) || 14;

                    // Scroll exactly one card width + gap
                    return cardWidth + gap;
                }

                // Arrow click handlers
                leftArrow?.addEventListener('click', () => {
                    const scrollAmount = getScrollAmount();
                    container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
                    setTimeout(updateArrowStates, 350);
                });

                rightArrow?.addEventListener('click', () => {
                    const scrollAmount = getScrollAmount();
                    container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
                    setTimeout(updateArrowStates, 350);
                });
            }
        });
    </script>



    <?php
    CModule::IncludeModule("iblock");
    CModule::IncludeModule("catalog");
    CModule::IncludeModule("sale");

    // Fetch Basket and Wishlist items
    $arBasketID = ['BASKET' => [], 'WISH' => []];
    $dbBasket = CSaleBasket::GetList(
        array("NAME" => "ASC", "ID" => "ASC"),
        array("FUSER_ID" => CSaleBasket::GetBasketUserID(), "LID" => SITE_ID, "ORDER_ID" => "NULL"),
        false,
        false,
        array("ID", "PRODUCT_ID", "DELAY")
    );
    while ($arBasket = $dbBasket->Fetch()) {
        if ($arBasket["DELAY"] == "Y") {
            $arBasketID["WISH"][$arBasket["PRODUCT_ID"]] = true;
        } else {
            $arBasketID["BASKET"][$arBasket["PRODUCT_ID"]] = true;
        }
    }

    // START CACHE OPTIMIZATION
    $cacheTime = 3600; // 1 hour
    $cacheId = 'hurry_buy_items_v1_' . md5(serialize($USER->GetUserGroupArray()));
    $cachePath = '/hurry_buy_items/';

    $obCache = new CPHPCache;
    $arHurryItems = [];

    if ($obCache->InitCache($cacheTime, $cacheId, $cachePath)) {
        // Cache found
        $vars = $obCache->GetVars();
        $arHurryItems = $vars['arHurryItems'];
    } elseif ($obCache->StartDataCache()) {
        // Cache expired or not found - Run heavy logic based on user's content
        $arSelect = array("ID", "NAME", "DETAIL_PAGE_URL", "PREVIEW_PICTURE", "DETAIL_PICTURE", "IBLOCK_ID", "CATALOG_GROUP_1");

        $arFilter = array(
            "IBLOCK_ID" => 128,
            "ACTIVE" => "Y",
            "CATALOG_AVAILABLE" => "Y", // Only in stock
        );

        $res = CIBlockElement::GetList(array("ID" => "DESC"), $arFilter, false, array("nTopCount" => 5000), $arSelect);

        while ($ob = $res->GetNextElement()) {
            $arFields = $ob->GetFields();

            // Price Calculation with Optimal Price
            $arOptimalPrice = CCatalogProduct::GetOptimalPrice($arFields["ID"], 1, $USER->GetUserGroupArray(), "N");

            if (!$arOptimalPrice || !isset($arOptimalPrice['RESULT_PRICE'])) {
                continue;
            }

            $price = $arOptimalPrice['RESULT_PRICE']['DISCOUNT_PRICE'];
            $basePrice = $arOptimalPrice['RESULT_PRICE']['BASE_PRICE'];
            $currency = $arOptimalPrice['RESULT_PRICE']['CURRENCY'];

            if (($basePrice - $price) > 0.01) {
                // It's a discount!
                $discountValue = $basePrice - $price;

                // Image processing
                $imgId = $arFields["PREVIEW_PICTURE"] ? $arFields["PREVIEW_PICTURE"] : $arFields["DETAIL_PICTURE"];
                $imgSrc = SITE_TEMPLATE_PATH . "/images/no_photo.png";
                if ($imgId) {
                    $file = CFile::ResizeImageGet($imgId, array('width' => 180, 'height' => 180), BX_RESIZE_IMAGE_PROPORTIONAL, true);
                    if ($file['src'])
                        $imgSrc = $file['src'];
                }

                $formattedPrice = FormatCurrency($price, $currency);
                $formattedOldPrice = FormatCurrency($basePrice, $currency);

                // Note: Wishlist/Basket status cannot be cached per user effectively here if the cache is shared by group, 
                // BUT we are caching per user group. 
                // However, specific user basket status (IN_WISHLIST / IN_BASKET) changes dynamically and is specific to the USER, not the group.
                // We should NOT cache the basket/wishlist boolean inside the cached array if we want it to update instantly.
                // WE WILL ADD BASKET STATUS AFTER CACHE LOADING.
    
                $arHurryItems[] = [
                    'NAME' => $arFields['NAME'],
                    'IMG' => $imgSrc,
                    'URL' => $arFields['DETAIL_PAGE_URL'],
                    'PRICE' => $formattedPrice,
                    'OLD_PRICE' => $formattedOldPrice,
                    'ID' => $arFields['ID'],
                    'DISCOUNT_VALUE' => $discountValue,
                    // 'IN_WISHLIST' => ... dynamic
                    // 'IN_BASKET' => ... dynamic
                ];
            }
        }

        // Sort by largest discount first
        usort($arHurryItems, function ($a, $b) {
            return $b['DISCOUNT_VALUE'] <=> $a['DISCOUNT_VALUE'];
        });

        // Save to cache
        $obCache->EndDataCache(array('arHurryItems' => $arHurryItems));
    }

    // Post-processing: Add dynamic Basket/Wishlist status (never cache this part)
    foreach ($arHurryItems as &$item) {
        $item['IN_WISHLIST'] = isset($arBasketID['WISH'][$item['ID']]);
        $item['IN_BASKET'] = isset($arBasketID['BASKET'][$item['ID']]);
    }
    unset($item);
    // END CACHE OPTIMIZATION
    // Note: Hurry to Buy block HTML is rendered after the catalog section
    
    ?>

    <? $APPLICATION->IncludeComponent("bitrix:catalog.section.list", "sections_compact_main", [
        "ADDITIONAL_COUNT_ELEMENTS_FILTER" => "additionalCountFilter",
        "ADD_SECTIONS_CHAIN" => "Y",
        "CACHE_FILTER" => "N",
        "CACHE_GROUPS" => "Y",
        "CACHE_TIME" => "36000000",
        "CACHE_TYPE" => "A",
        "COMPOSITE_FRAME_MODE" => "A",
        "COMPOSITE_FRAME_TYPE" => "AUTO",
        "COUNT_ELEMENTS" => "N",
        "COUNT_ELEMENTS_FILTER" => "CNT_ACTIVE",
        "FILTER_NAME" => "sectionsFilter",
        "HIDE_SECTIONS_WITH_ZERO_COUNT_ELEMENTS" => "N",
        "IBLOCK_ID" => "128",
        "IBLOCK_TYPE" => "aspro_max_catalog",
        "SECTION_CODE" => "",
        "SECTION_FIELDS" => [
            0 => "NAME",
            1 => "PICTURE",
            2 => "",
        ],
        "SECTION_ID" => $_REQUEST["SECTION_ID"],
        "SECTION_URL" => "",
        "SECTION_USER_FIELDS" => [
            0 => "UF_COLOR",
            1 => "",
        ],
        "SHOW_PARENT_NAME" => "Y",
        "TOP_DEPTH" => "2",
        "VIEW_MODE" => "LINE",
        "COMPONENT_TEMPLATE" => "sections_compact_main",
        "SORT" => "SORT",
        "SORT_ORDER" => "ASC",
        "SORT_2" => "ID",
        "SORT_ORDER_2" => "ASC",
        "TITLE_BLOCK_SHOW" => "Y",
        "TITLE_BLOCK" => "Истории",
        "TITLE_BLOCK_ALL" => "Все истории",
        "ALL_URL" => "",
    ], FALSE); ?>

    <?php if (!empty($arHurryItems)): ?>
        <!-- Hurry to Buy Block - Placed after Catalog -->
        <div class="hurry-buy-section drag-block" data-order="33">
            <div class="promotions-header">
                <h2 class="promotions-title"><span>Успейте купить</span></h2>
            </div>

            <div class="hurry-buy-content">
                <div class="hurry-arrow left">
                    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path
                            d="M1 6.36377C0.447715 6.36377 0 6.81148 0 7.36377C0 7.91605 0.447715 8.36377 1 8.36377V7.36377V6.36377ZM14.7071 8.07088C15.0976 7.68035 15.0976 7.04719 14.7071 6.65666L8.34315 0.292702C7.95262 -0.0978227 7.31946 -0.0978227 6.92893 0.292702C6.53841 0.683226 6.53841 1.31639 6.92893 1.70692L12.5858 7.36377L6.92893 13.0206C6.53841 13.4111 6.53841 14.0443 6.92893 14.4348C7.31946 14.8254 7.95262 14.8254 8.34315 14.4348L14.7071 8.07088ZM1 7.36377V8.36377H14V7.36377V6.36377H1V7.36377Z"
                            fill="#F9F9F9" />
                    </svg>
                </div>

                <div class="hurry-cards-container">
                    <?php foreach ($arHurryItems as $item): ?>
                        <div class="hurry-card">
                            <span class="hurry-favorite js-item-action wish_item <?= $item['IN_WISHLIST'] ? 'added in' : '' ?>"
                                data-action="favorite" data-item="<?= $item['ID'] ?>" data-quantity="1"
                                title="<?= $item['IN_WISHLIST'] ? 'Удалить из избранного' : 'В избранное' ?>"
                                data-title="В избранное" data-title_added="Удалить из избранного">
                                <svg width="24" height="22" viewBox="0 0 24 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path
                                        d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
                                        fill="<?= $item['IN_WISHLIST'] ? '#FE6F00' : 'none' ?>"
                                        stroke="<?= $item['IN_WISHLIST'] ? '#FE6F00' : '#CCCCCC' ?>" stroke-width="2" />
                                </svg>
                            </span>

                            <a href="<?= $item['URL'] ?>" class="hurry-img-container">
                                <img src="<?= $item['IMG'] ?>" alt="<?= $item['NAME'] ?>" class="hurry-img">
                            </a>

                            <div class="hurry-content">
                                <a href="<?= $item['URL'] ?>" class="hurry-title"
                                    title="<?= $item['NAME'] ?>"><?= $item['NAME'] ?></a>

                                <div class="hurry-prices">
                                    <?php if ($item['OLD_PRICE']): ?>
                                        <div class="hurry-old-price"><?= $item['OLD_PRICE'] ?></div>
                                    <?php endif; ?>
                                    <div class="hurry-new-price"><?= $item['PRICE'] ?></div>
                                </div>

                                <div class="hurry-btn-wrapper">
                                    <a href="javascript:void(0);" class="hurry-btn to-cart" data-item="<?= $item['ID'] ?>"
                                        style="<?= $item['IN_BASKET'] ? 'display:none;' : '' ?>">
                                        <span>В корзину</span>
                                    </a>
                                    <a href="/basket/" class="hurry-btn in-cart" data-item="<?= $item['ID'] ?>"
                                        style="<?= $item['IN_BASKET'] ? '' : 'display:none;' ?>">
                                        <span>В корзине</span>
                                    </a>
                                </div>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>

                <div class="hurry-arrow right">
                    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path
                            d="M1 6.36377C0.447715 6.36377 0 6.81148 0 7.36377C0 7.91605 0.447715 8.36377 1 8.36377V7.36377V6.36377ZM14.7071 8.07088C15.0976 7.68035 15.0976 7.04719 14.7071 6.65666L8.34315 0.292702C7.95262 -0.0978227 7.31946 -0.0978227 6.92893 0.292702C6.53841 0.683226 6.53841 1.31639 6.92893 1.70692L12.5858 7.36377L6.92893 13.0206C6.53841 13.4111 6.53841 14.0443 6.92893 14.4348C7.31946 14.8254 7.95262 14.8254 8.34315 14.4348L14.7071 8.07088ZM1 7.36377V8.36377H14V7.36377V6.36377H1V7.36377Z"
                            fill="#F9F9F9" />
                    </svg>
                </div>
            </div>
        </div>
    <?php endif; ?>
    <!-- End Hurry to Buy Block -->

    <!-- Hurry to Buy - Cart and Favorites Handlers -->
    <script>
        document.addEventListener('DOMContentLoaded', function () {
            // Add to cart click handler for .to-cart buttons
            document.querySelectorAll('.hurry-btn.to-cart').forEach(btn => {
                btn.addEventListener('click', function (e) {
                    e.preventDefault();
                    e.stopPropagation();

                    const id = this.dataset.item;
                    if (!id) return;

                    const button = this;
                    const span = button.querySelector('span');
                    const originalText = span ? span.textContent : '';
                    if (span) span.textContent = 'Добавляем...';
                    button.style.pointerEvents = 'none';

                    const formData = new FormData();
                    formData.append('add_item', 'Y');
                    formData.append('item', id);
                    formData.append('quantity', '1');

                    fetch('/ajax/item.php', {
                        method: 'POST',
                        body: formData,
                        credentials: 'same-origin'
                    })
                        .then(response => response.text())
                        .then(text => {
                            let data;
                            try {
                                data = text ? JSON.parse(text) : { STATUS: 'OK' };
                            } catch (e) {
                                data = { STATUS: 'OK' };
                            }
                            if (data.STATUS === 'OK' || !text) {
                                // Reset button text so it's correct if the item is later removed (which shows this button again)
                                if (span) span.textContent = originalText;

                                // Use Aspro's standard function to mark product as added
                                if (typeof markProductAddBasket === 'function') {
                                    markProductAddBasket(id);
                                }
                                // Refresh basket counters
                                if (typeof reloadBasketCounters === 'function') {
                                    reloadBasketCounters();
                                }
                                // Reload mini-cart with 'open' to show the popup
                                if (typeof basketTop === 'function') {
                                    basketTop('open');
                                }
                                // Trigger basket change event
                                if (typeof BX !== 'undefined' && BX.onCustomEvent) {
                                    BX.onCustomEvent('OnBasketChange');
                                }
                            } else {
                                if (span) span.textContent = originalText;
                            }
                        })
                        .catch(() => { if (span) span.textContent = originalText; })
                        .finally(() => { button.style.pointerEvents = ''; });
                });
            });
        });
    </script>


    <!-- Catalog Form Block - Moved from catalog template -->
    <div class="catalog__from">
        <div class="catalog__from-text">Изготавливаем под заказ фундаментные болты всех форм и размеров</div>
        <button class="catalog__from-button" type="button">Оставить заявку</button>
    </div>

    <? $APPLICATION->IncludeComponent("bitrix:news.detail", "template-company", [
        "ACTIVE_DATE_FORMAT" => "d.m.Y",
        // Формат показа даты
        "ADD_ELEMENT_CHAIN" => "N",
        // Включать название элемента в цепочку навигации
        "ADD_SECTIONS_CHAIN" => "N",
        // Включать раздел в цепочку навигации
        "AJAX_MODE" => "N",
        // Включить режим AJAX
        "AJAX_OPTION_ADDITIONAL" => "",
        // Дополнительный идентификатор
        "AJAX_OPTION_HISTORY" => "N",
        // Включить эмуляцию навигации браузера
        "AJAX_OPTION_JUMP" => "N",
        // Включить прокрутку к началу компонента
        "AJAX_OPTION_STYLE" => "Y",
        // Включить подгрузку стилей
        "BROWSER_TITLE" => "-",
        // Установить заголовок окна браузера из свойства
        "CACHE_GROUPS" => "Y",
        // Учитывать права доступа
        "CACHE_TIME" => "36000000",
        // Время кеширования (сек.)
        "CACHE_TYPE" => "A",
        // Тип кеширования
        "CHECK_DATES" => "Y",
        // Показывать только активные на данный момент элементы
        "COMPOSITE_FRAME_MODE" => "A",
        // Голосование шаблона компонента по умолчанию
        "COMPOSITE_FRAME_TYPE" => "AUTO",
        // Содержимое компонента
        "DETAIL_URL" => "",
        // URL страницы детального просмотра (по умолчанию - из настроек инфоблока)
        "DISPLAY_BOTTOM_PAGER" => "N",
        // Выводить под списком
        "DISPLAY_DATE" => "Y",
        // Выводить дату элемента
        "DISPLAY_NAME" => "Y",
        // Выводить название элемента
        "DISPLAY_PICTURE" => "Y",
        // Выводить детальное изображение
        "DISPLAY_PREVIEW_TEXT" => "Y",
        // Выводить текст анонса
        "DISPLAY_TOP_PAGER" => "N",
        // Выводить над списком
        "ELEMENT_CODE" => "",
        // Код новости
        "ELEMENT_ID" => "67670",
        // ID новости
        "FIELD_CODE" => [    // Поля
            0 => "NAME",
            1 => "PREVIEW_TEXT",
            2 => "PREVIEW_PICTURE",
            3 => "",
        ],
        "IBLOCK_ID" => "423",
        // Код информационного блока
        "IBLOCK_TYPE" => "aspro_max_content",
        // Тип информационного блока (используется только для проверки)
        "IBLOCK_URL" => "",
        // URL страницы просмотра списка элементов (по умолчанию - из настроек инфоблока)
        "INCLUDE_IBLOCK_INTO_CHAIN" => "N",
        // Включать инфоблок в цепочку навигации
        "MESSAGE_404" => "",
        // Сообщение для показа (по умолчанию из компонента)
        "META_DESCRIPTION" => "-",
        // Установить описание страницы из свойства
        "META_KEYWORDS" => "-",
        // Установить ключевые слова страницы из свойства
        "PAGER_BASE_LINK_ENABLE" => "N",
        // Включить обработку ссылок
        "PAGER_SHOW_ALL" => "N",
        // Показывать ссылку "Все"
        "PAGER_TEMPLATE" => ".default",
        // Шаблон постраничной навигации
        "PAGER_TITLE" => "Страница",
        // Название категорий
        "PROPERTY_CODE" => [    // Свойства
            0 => "TEXT_COMPANY",
            1 => "TEXT_COMPANY_TWO",
            2 => "TEXT_COMPANY_THREE",
            3 => "TEXT_COMPANY_FOUR",
            4 => "TEXT_COMPANY_FIVE",
            5 => "TEXT_COMPANY_SIX",
            6 => "COMPANY_PICTURE",
            7 => "COMPANY_PICTURE_TWO",
            8 => "COMPANY_PICTURE_THREE",
            9 => "COMPANY_PICTURE_FOUR",
            10 => "COMPANY_PICTURE_FIVE",
            11 => "COMPANY_PICTURE_SIX",
            12 => "",
        ],
        "REGION" => $arRegion,
        "REVERCE_IMG_BLOCK" => "N",
        "SET_BROWSER_TITLE" => "N",
        // Устанавливать заголовок окна браузера
        "SET_CANONICAL_URL" => "N",
        // Устанавливать канонический URL
        "SET_LAST_MODIFIED" => "N",
        // Устанавливать в заголовках ответа время модификации страницы
        "SET_META_DESCRIPTION" => "N",
        // Устанавливать описание страницы
        "SET_META_KEYWORDS" => "N",
        // Устанавливать ключевые слова страницы
        "SET_STATUS_404" => "N",
        // Устанавливать статус 404
        "SET_TITLE" => "N",
        // Устанавливать заголовок страницы
        "SHOW_404" => "N",
        // Показ специальной страницы
        "STRICT_SECTION_CHECK" => "N",
        // Строгая проверка раздела для показа элемента
        "TYPE_BLOCK" => "type1",
        "TYPE_IMG" => "lg",
        "USE_PERMISSIONS" => "N",
        // Использовать дополнительное ограничение доступа
        "USE_SHARE" => "N",
        // Отображать панель соц. закладок
        "COMPONENT_TEMPLATE" => ".default",
    ], FALSE); ?>

    <style>
        .promotions-block {
            max-width: 1160px;
            width: 100%;
            /* Margin handled by Unified Spacing System */
            padding: 0;
            box-sizing: border-box;
            font-family: 'Open Sans', sans-serif;
        }

        .promotions-header {
            width: 100%;
            border-bottom: 1px solid #FE6F00;
            padding-bottom: 10px;
            margin-bottom: 30px;
            display: flex;
            align-items: flex-start;
        }

        .promotions-title {
            font-family: 'Open Sans', sans-serif;
            font-weight: 700;
            font-size: 32px;
            line-height: 44px;
            letter-spacing: 0.02em;
            color: #000000;
            margin: 0;
        }

        .promotions-grid {
            display: flex;
            flex-direction: row;
            justify-content: space-between;
            align-items: flex-start;
            gap: 20px;
            flex-wrap: wrap;
        }

        .promotion-item {
            width: 32%;
            min-width: 0;
            flex-grow: 1;
            display: flex;
            flex-direction: column;
            gap: 16px;
        }

        .promotion-img {
            width: 100%;
            height: 238px;
            border-radius: 20px;
            background-size: cover;
            background-position: center;
            background-repeat: no-repeat;
            background-color: #f0f0f0;
        }

        .promotion-text {
            font-family: 'Open Sans', sans-serif;
            font-weight: 600;
            font-size: 20px;
            line-height: 27px;
            letter-spacing: 0.02em;
            text-align: left;
            color: #000000;
        }

        /* 1024px: Show 3 items, 0 padding to fix "huge offsets", img height 195px */
        @media (max-width: 1024px) {
            .promotions-block {
                padding: 0;
                /* Margin handled by Unified Spacing System */
            }

            .promotion-item {
                width: 31%;
            }

            .promotion-img {
                height: 195px;
                /* User requested 195px height */
            }

            .promotion-item:nth-child(n+4) {
                display: none;
            }
        }

        /* 769px: Show 2 items, 0px side padding */
        @media (max-width: 769px) {
            .promotions-block {
                padding: 0;
                /* Margin handled by Unified Spacing System */
            }

            .promotion-item {
                width: 48%;
            }

            .promotion-item:nth-child(n+3) {
                display: none !important;
            }

            .promotions-title {
                font-size: 25px;
                line-height: 34px;
            }
        }

        /* 500px and below: Further reduce spacing */
        @media (max-width: 500px) {
            .promotions-block {
                /* Margin handled by Unified Spacing System */
                padding: 0;
            }
        }

        /* 480px: 1 item, fill width, minimal spacing */
        @media (max-width: 480px) {
            .promotions-block {
                /* Margin handled by Unified Spacing System */
                padding: 0;
            }

            .promotion-item {
                width: 100%;
            }

            .promotion-item:nth-child(n+2) {
                display: none !important;
            }

            .promotion-img {
                height: 282px;
            }

            .promotion-text {
                font-size: 18px;
                line-height: 24px;
                text-align: center;
            }

            .promotions-header {
                justify-content: flex-start;
                text-align: left;
            }

            .promotions-block .promotions-title::after {
                content: 'Акция';
            }

            .promotions-block .promotions-title span {
                display: none;
            }

            .promotions-title {
                font-size: 24px;
                line-height: 33px;
            }
        }

        /* 320px: minimal spacing */
        @media (max-width: 320px) {
            .promotions-block {
                /* Margin handled by Unified Spacing System */
                padding: 0;
            }

            .promotion-img {
                height: 180px;
                /* User requested 180px height */
            }

            .promotion-text {
                margin-top: 0;
                text-align: center;
                font-size: 14px;
                /* Smaller font to fit in one line */
                line-height: 1.2;
                white-space: nowrap;
                /* Force one line */
                overflow: hidden;
                text-overflow: ellipsis;
            }

            .promotions-title {
                font-size: 16px;
                line-height: 22px;
            }
        }

        /* ==============================================
           UNIFIED SECTION SPACING SYSTEM
           Consistent gaps between all major sections:
           - Desktop (1920px+): 48px
           - Tablet (1024px): 35px
           - Tablet Portrait (768px): 25px
           - Mobile (480px): 20px
           - Small Mobile (320px): 15px
           ============================================== */

        /* Base spacing - 48px between all major blocks, EXCEPT specific pairs */
        .sclad-content,
        .catalog-elar {
            margin-top: 48px;
        }

        /* REMOVE SPACING between Company and Promotions */
        .company-content,
        .promotions-block {
            margin-top: 0 !important;
            padding-top: 0 !important;
            margin-bottom: 0 !important;
            padding-bottom: 0 !important;
        }

        /* REMOVE SPACING between Catalog and Promotions (if adjacent) */
        .catalog-elar+.promotions-block,
        .section-compact-list+.promotions-block {
            margin-top: 0 !important;
        }

        /* promotion-text to title-catalog should have same gap */
        .promotions-grid {
            margin-bottom: 0;
        }

        /* 1024px breakpoint */
        @media (max-width: 1200px) {

            .promotions-block,
            .company-content,
            .sclad-content,
            .catalog-elar {
                margin-top: 35px;
            }

            .flex-title {
                margin-top: 35px;
            }
        }

        /* 768px breakpoint */
        @media (max-width: 1023px) {

            .promotions-block,
            .company-content,
            .sclad-content,
            .catalog-elar {
                margin-top: 25px;
            }

            .flex-title {
                margin-top: 25px;
            }
        }

        /* 480px breakpoint */
        @media (max-width: 767px) {

            .promotions-block,
            .company-content,
            .sclad-content,
            .catalog-elar {
                margin-top: 20px;
            }

            .flex-title {
                margin-top: 20px;
            }
        }

        /* 320px breakpoint */
        @media (max-width: 479px) {

            .promotions-block,
            .company-content,
            .sclad-content,
            .catalog-elar {
                margin-top: 15px;
            }

            .flex-title {
                margin-top: 15px;
            }
        }

        /* =============================================
           FIX: Sclad title spacing - override all Bitrix theme styles
           This ensures the gap between Акции and Склад is consistent
           ============================================= */
        .maxwidth-theme.logo-row.flex-title {
            margin-top: 48px !important;
            padding-top: 0 !important;
            padding-bottom: 0 !important;
            margin-bottom: 0 !important;
        }

        /* Also ensure sclad-content doesn't add extra top spacing */
        .sclad-content {
            margin-top: 0 !important;
            padding-top: 32px !important;
        }

        @media (max-width: 1200px) {
            .maxwidth-theme.logo-row.flex-title {
                margin-top: 35px !important;
            }
        }

        @media (max-width: 1023px) {
            .maxwidth-theme.logo-row.flex-title {
                margin-top: 25px !important;
            }
        }

        @media (max-width: 767px) {
            .maxwidth-theme.logo-row.flex-title {
                margin-top: 20px !important;
            }
        }

        @media (max-width: 479px) {
            .maxwidth-theme.logo-row.flex-title {
                margin-top: 15px !important;
            }
        }

        .bx-mac .row.flexbox:after,
        .bx-mac .row.flexbox:before,
        .bx-ios .row.flexbox:after,
        .bx-ios .row.flexbox:before {
            width: 0% !important;
        }
    </style>

    <div class="promotions-block drag-block" data-order="34">
        <div class="promotions-header">
            <h2 class="promotions-title"><span>Акции</span></h2>
        </div>
        <div class="promotions-grid">
            <a href="https://elar.group/sale/skidki_do_10_na_mufty_mebelnye/" class="promotion-item"
                style="text-decoration: none;">
                <div class="promotion-img" style="background-image: url('sale1.png');"></div>
                <div class="promotion-text">Скидка 10 % на муфту мебельную</div>
            </a>
            <a href="https://elar.group/sale/besplatnaya_dostavka_po_spb_pri_zakaze_ot_50_000_r/" class="promotion-item"
                style="text-decoration: none;">
                <div class="promotion-img" style="background-image: url('sale2.png');"></div>
                <div class="promotion-text">Бесплатная доставка по СПБ при заказе от 50 000 р.</div>
            </a>
            <a href="https://elar.group/catalog/bonki/" class="promotion-item" style="text-decoration: none;">
                <div class="promotion-img" style="background-image: url('sale3.png');"></div>
                <div class="promotion-text">Акция на производство</div>
            </a>
        </div>
    </div>

    <? $APPLICATION->IncludeComponent("bitrix:news.detail", "template-sclad", [
        "ACTIVE_DATE_FORMAT" => "d.m.Y",
        "ADD_ELEMENT_CHAIN" => "N",
        "ADD_SECTIONS_CHAIN" => "N",
        "AJAX_MODE" => "N",
        "AJAX_OPTION_ADDITIONAL" => "",
        "AJAX_OPTION_HISTORY" => "N",
        "AJAX_OPTION_JUMP" => "N",
        "AJAX_OPTION_STYLE" => "Y",
        "BROWSER_TITLE" => "-",
        "CACHE_GROUPS" => "Y",
        "CACHE_TIME" => "36000000",
        "CACHE_TYPE" => "A",
        "CHECK_DATES" => "Y",
        "COMPOSITE_FRAME_MODE" => "A",
        "COMPOSITE_FRAME_TYPE" => "AUTO",
        "DETAIL_URL" => "",
        "DISPLAY_BOTTOM_PAGER" => "N",
        "DISPLAY_DATE" => "Y",
        "DISPLAY_NAME" => "Y",
        "DISPLAY_PICTURE" => "Y",
        "DISPLAY_PREVIEW_TEXT" => "Y",
        "DISPLAY_TOP_PAGER" => "N",
        "ELEMENT_CODE" => "",
        "ELEMENT_ID" => "67671",
        "FIELD_CODE" => [
            0 => "NAME",
            1 => "PREVIEW_TEXT",
            2 => "PREVIEW_PICTURE",
            3 => "",
        ],
        "IBLOCK_ID" => "423",
        "IBLOCK_TYPE" => "aspro_max_content",
        "IBLOCK_URL" => "",
        "INCLUDE_IBLOCK_INTO_CHAIN" => "N",
        "MESSAGE_404" => "",
        "META_DESCRIPTION" => "-",
        "META_KEYWORDS" => "-",
        "PAGER_BASE_LINK_ENABLE" => "N",
        "PAGER_SHOW_ALL" => "N",
        "PAGER_TEMPLATE" => ".default",
        "PAGER_TITLE" => "Страница",
        "PROPERTY_CODE" => [
            0 => "TEXT_COMPANY",
            1 => "TEXT_COMPANY_TWO",
            2 => "TEXT_COMPANY_THREE",
            3 => "TEXT_COMPANY_FOUR",
            4 => "TEXT_COMPANY_FIVE",
            5 => "TEXT_COMPANY_SIX",
            6 => "COMPANY_PICTURE",
            7 => "COMPANY_PICTURE_TWO",
            8 => "COMPANY_PICTURE_THREE",
            9 => "COMPANY_PICTURE_FOUR",
            10 => "COMPANY_PICTURE_FIVE",
            11 => "COMPANY_PICTURE_SIX",
            12 => "",
        ],
        "REGION" => $arRegion,
        "REVERCE_IMG_BLOCK" => "N",
        "SET_BROWSER_TITLE" => "N",
        "SET_CANONICAL_URL" => "N",
        "SET_LAST_MODIFIED" => "N",
        "SET_META_DESCRIPTION" => "N",
        "SET_META_KEYWORDS" => "N",
        "SET_STATUS_404" => "N",
        "SET_TITLE" => "N",
        "SHOW_404" => "N",
        "STRICT_SECTION_CHECK" => "N",
        "TYPE_BLOCK" => "type1",
        "TYPE_IMG" => "lg",
        "USE_PERMISSIONS" => "N",
        "USE_SHARE" => "N",
        "COMPONENT_TEMPLATE" => "template-sclad",
    ], FALSE); ?>



    <style>
        .text-company-description b {

            color: rgb(0, 0, 0);
            font-family: 'Open Sans';
            font-size: 20px;
            font-weight: 600;
            line-height: 27px;
        }

        .catalog-elar .section-compact-list__link {
            display: inline-block;
            color: rgb(0, 0, 0);
            font-family: 'Open Sans';
            font-size: 24px;
            font-weight: 700;
            line-height: 33px;
            height: 33px;
            padding-left: 10px;
            border-radius: 6px 0px 0px 6px;
            padding-right: 20px;
        }

        .catalog-elar .section-compact-list__info {
            padding: 0px;
            padding-top: 20px;
        }

        .company-content {
            padding-bottom: 0px;
            padding-top: 32px !important;
            /* Margin handled by Unified Spacing System */
        }

        .container {
            max-width: 1160px;
        }

        .catalog-elar .row.flexbox {
            padding: 0px;
        }

        .flex-title {
            /* Margin handled by Unified Spacing System */
            padding-bottom: 32px;
        }

        .catalog-elar .section-compact-list__info {
            max-width: 210px;
            width: 100%;
        }

        .catalog-elar .color-padding {
            padding-right: 0px;
        }

        .wraps>.wrapper_inner {
            padding-bottom: 0px;
        }

        .sclad-content .text-company-description {
            padding-top: 0px;
        }

        .sclad-content {
            padding-top: 32px !important;
        }

        .catalog-elar {
            padding-top: 0px;
            /* Margin handled by Unified Spacing System */
        }

        .company-content .picutre-company {
            background-size: cover;
        }

        .sclad-content .advanten-company-item {
            min-height: 60px;
        }

        .company-content .text-company-description {
            padding-top: 0px;
        }

        .sclad-content .picutre-company {
            background-size: cover;
        }

        .container .maxwidth-theme {
            padding-left: 0px;
            padding-right: 0px;
        }

        .catalog__button__orange {
            margin: 30px auto 0;
            max-width: 153px;
            width: 100%;
            height: 31px;
            box-sizing: border-box;
            border: 1px solid rgb(254, 111, 0);
            border-radius: 100px;
            color: rgb(254, 111, 0);
            font-family: Open Sans;
            font-size: 16px;
            font-weight: 600;
            line-height: 22px;
            letter-spacing: 2%;
            background: #FFF;
            cursor: pointer;
            display: none;

        }

        .catalog__link__watch__all {
            display: none
        }

        .catalog-elar .row.flexbox {
            margin: 0;
        }

        .catalog-elar {
            /* Margin handled by Unified Spacing System */
        }

        .top-block-wrapper {
            display: none;
        }

        .sclad-content .text-company-description {
            font-size: 16px;
            font-weight: 300;
            line-height: 120%;
        }

        .text-item-company {
            color: rgb(0, 0, 0);
            font-family: Open Sans;
            font-size: 16px;
            font-weight: 300;
            line-height: 120%;
        }

        .catalog-elar .section-compact-list__link {
            color: rgb(0, 0, 0) !important;
            padding-left: 7px;
        }

        .catalog-elar .section-compact-list__link:hover span {
            color: rgb(0, 0, 0) !important;
        }

        .catalog-elar {
            margin-top: 48px;
        }

        @media (max-width: 1024px) {
            .banner {
                padding: 0 48px;
                padding-top: 91px;
                height: 500px;
            }

            .advantage__block {
                max-width: 207px;
                height: 148px;
                padding: 0 58px;
            }

            .advantage__block__info {
                font-size: 16px;
                font-weight: 600;
                line-height: 22px;
            }

            ._flex {
                justify-content: center;
                grid-gap: 20px;
            }

            .catalog__from-text {
                max-width: 441px;
            }
        }

        @media (max-width: 768px) {


            .middle {
                padding: 0 15px;
            }

            .banner {
                padding: 0 48px;
                padding-top: 67px;
                height: 358px;
            }

            .banner__title {
                font-size: 36px;
                font-weight: 700;
                line-height: 49px;
                margin-bottom: 20px;
            }

            .banner__subtitle {
                font-size: 20px;
                font-weight: 600;
                line-height: 27px;
                margin-bottom: 32px;
            }

            .banner .orange__button {
                max-width: 180px;
                height: 50px;
                font-size: 16px;
                font-weight: 600;
                line-height: 50px;
            }

            .advantage__block {
                max-width: 150.5px;
                height: 130px;
                padding: 0 35px;
            }

            .advantage__block__info {
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }

            ._flex {
                grid-gap: 10px;
            }

            .advantage__block_img {
                width: 50px;
                height: 40px;
            }

            /* flex-title and company-content margins controlled by unified spacing system */

            .catalog__from-button {
                max-width: 179px;
                height: 50px;
                font-size: 16px;
                font-weight: 600;
                line-height: 22px;
            }
        }


        @media (max-width: 1024px) {
            .catalog-elar .row.flexbox .item {

                width: 100%;
                overflow: hidden;
                height: 221px;
                align-items: flex-end;
                border-radius: 20px;
            }

            .catalog-elar .row.flexbox {
                gap: 60px 0;
                margin: 0px;
            }

            .catalog-elar .section-compact-list__link {
                padding-right: 10px;
                font-size: 20px;
                font-weight: 700;
                line-height: 27px;
                height: 28px;
            }

            .catalog-elar .item-picture-catalog {
                right: -9px;
                background-size: contain;
                width: 100%;
                height: 100%;
                max-width: 221px;
                max-height: 221px;
            }

            .catalog-elar {
                /* Margin handled by Unified Spacing System */
            }

            .catalog-elar .section-compact-list__info span {
                font-size: 20px;
                font-weight: 700;
                line-height: 27px;
            }

            .catalog-elar .section-compact-list__info {
                max-width: 170px;
                height: 170px;
                width: 100%;
            }

            .company-content .company-advanted {
                max-width: 570px;
                width: 100%;
            }

            .sclad-content .adv-sclad {
                margin-bottom: 20px;
            }

            .sclad-content .company-advanted {
                max-width: 570px;
                width: 100%;
            }

            .sclad-content .picutre-company {
                max-width: 354px;
                width: 100%;
            }

            .middle>.container {
                padding: 0 15px !important;
            }
        }

        @media (max-width: 769px) {
            .catalog-elar .section-compact-list__link {
                height: 26px;
            }

            .flex-title {
                padding-bottom: 32px;
            }

            /* company-content margin controlled by unified spacing system */

            .catalog-elar .row.flexbox {
                font-size: 25px;
                font-weight: 700;
                line-height: 34px;
            }

            .company-content .text-item-company {
                max-width: 408px;
                width: 100%;
            }

            .company-content .company-advanted {
                max-width: 100%;
            }

            .middle>.container {
                padding: 0px !important;
            }

            .company-content .text-company-description {
                font-size: 18px;
            }

            .sclad-content .text-company-description {
                font-size: 16px;
                font-weight: 300;
                line-height: 120%;
            }

            .company-content .text-company-description br {
                display: none;
            }

            .company-content .text-company-description {
                font-size: 20px;
                font-weight: 600;
                line-height: 27px;
            }

            .sclad-content .adv-sclad {
                margin-bottom: 10px;
            }

            .company-content .text-item-company {
                font-family: 'Open Sans';
                font-size: 16px;
                font-weight: 300;
                line-height: 120%;
            }

            .sclad-content .text-company-description b {
                font-size: 20px;
            }

            .sclad-content .company-advanted {
                max-width: 100%;
            }

            .sclad-content .adv-sclad {
                padding-left: 0px;
            }

            .sclad-content .text-item-company {
                max-width: 100%;
            }

            .catalog-elar .row.flexbox {
                gap: 30px 0;
            }

            .title-catalog div {
                font-size: 25px;

                line-height: 34px;
            }
        }

        @media (max-width: 600px) {
            .catalog-elar .row.flexbox .item {
                width: 100%;
                max-width: 100%;

            }

            .catalog-elar .section-compact-list__link {
                padding: 0;
                position: static;
                padding-left: 20px;
                width: auto;
            }

            .catalog-elar .section-compact-list__info {
                max-width: 100%;
                display: flex;
                align-items: flex-start;
                flex-direction: column;
            }

            .title-catalog {
                display: flex;
                align-items: center;
            }

            .center {
                justify-content: center;
            }

            .catalog__link__watch__all {
                color: rgb(254, 111, 0);
                font-family: Open Sans;
                font-size: 14px;
                font-weight: 700;
                line-height: 19px;
            }

            .catalog-elar .section-compact-list__info {

                max-width: 100%;
            }

            .advantage__block__info {
                font-size: 12px;
                font-weight: 600;
                line-height: 16px;
            }

            .catalog-elar .row.flexbox {
                gap: 10px 0;
            }

            .sclad-content .text-company-description {
                font-size: 14px;
                font-weight: 300;
                line-height: 120%;
                padding-bottom: 32px;
            }

            .sclad-content .text-company-description b {
                font-size: 14px;
                font-weight: 700;
                line-height: 19px;
            }

            .company-content .text-company-description {
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }

            .title-catalog div {
                line-height: 33px;
            }

            .flex-title {
                padding-bottom: 20px;
            }

            /* company-content margin controlled by unified spacing system */

            .catalog__button__orange {
                display: block;
            }

            .unactive__catalog__item {
                display: none;
            }


            .banner {
                padding: 0 20px;
                padding-top: 48px;
                height: 240px;
                border-radius: 0px;
            }

            .banner__title {
                font-size: 24px;
                font-weight: 700;
                line-height: 33px;
            }

            .banner__subtitle {
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }

            .banner .orange__button {
                width: 150px;
                height: 40px;
                font-size: 14px;
                font-weight: 600;
                line-height: 40px;

            }

            .advantages {
                /* Margin handled by Unified Spacing System */
            }

            .advantage__block {
                width: 101px;
                height: 124px;

                padding: 0 5px;
            }

            .catalog__from {
                flex-direction: column;
                justify-content: normal;
            }

            .catalog__from-text {
                max-width: 309px;
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
                text-align: center;
                margin-bottom: 20px;
            }

            .catalog__from-button {
                max-width: 162px;
                height: 40px;
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }

            .company-content .text-item-company {
                font-size: 14px;
                font-weight: 300;
                line-height: 120%;
            }

            .company-content .text-company-description {
                padding-bottom: 20px;
            }

            .sclad-content .text-item-company {

                font-size: 14px;
                font-weight: 300;
                line-height: 120%;
            }
        }

        @media (max-width: 340px) {
            .catalog__from {
                width: 100%;
            }

            .banner {
                padding: 0 20px;
                padding-top: 42px;
                height: 240px;
                border-radius: 0px;
            }

            .banner__title {
                font-size: 24px;
                font-weight: 700;
                line-height: 33px;
                text-align: center;
                margin-bottom: 12px;
            }

            ._flex {
                flex-direction: column;
            }

            .advantage__block {
                width: 100%;
                max-width: 100%;
                height: 70px;
                flex-direction: row;
                align-items: center;
                grid-gap: 20px;
                justify-content: flex-start;
                padding: 0 20px;
            }

            .banner__subtitle {
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
                align-items: center;
                margin-bottom: 20px;

            }

            .advantage__block_img {
                margin: 0px;
            }

            .banner .orange__button {
                display: block;
                margin: 0 auto;
            }

            .center {}

            .title-catalog div {
                font-size: 16px;
                font-weight: 700;
                line-height: 22px;
            }

            .company-content .text-company-description {
                padding-bottom: 12px;
            }

            .company-content img {
                width: 30px;

            }

            /* flex-title and company-content margins controlled by unified spacing system */

            .company-content .advanten-company-item {
                padding: 20px 20px;
            }

            .sclad-content .text-item-company {
                font-size: 14px;
                font-weight: 300;
                line-height: 120%;
            }

            .footer {
                margin-top: 48px !important;
            }

            .catalog-elar .section-compact-list__link {
                border-radius: 0px 6px 6px 0px;
                margin-bottom: 1px;
                padding-right: 5px;
            }

            .company-content .text-item-company {
                font-size: 14px;
                font-weight: 300;
                line-height: 120%;
            }

            .advanten-company-item {
                gap: 0 10px;
            }

            .sclad-content .advanten-company-item {
                min-height: 50px;
            }

            .sclad-content .adv-sclad {
                margin-bottom: 10px;
            }

            .company-content .text-company-description {
                max-width: 267px;
            }

            .flex-title {
                padding-bottom: 12px;
            }

        }
    </style>
    <script>
        document.querySelector("#middle").prepend(document.querySelector(".advantages"));
        document.querySelector("#middle").prepend(document.querySelector(".banner"));
    </script>
    <script>
        document.querySelector('.catalog__button__orange').addEventListener('click', function () {
            console.log('Клик по кнопке!');
            document.querySelectorAll('.unactive__catalog__item').forEach(hidCatItem => {
                hidCatItem.classList.remove('unactive__catalog__item');
            });
            document.querySelector('.catalog__button__orange').remove();
        });
    </script>
</div>
<? require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/footer.php"); ?>