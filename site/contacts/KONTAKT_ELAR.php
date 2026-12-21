<?

require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/header.php");
$APPLICATION->SetPageProperty("HIDE_LEFT_BLOCK", "Y");
$APPLICATION->SetTitle("Контакты");
?>
    <!--    <script src="https://api-maps.yandex.ru/2.1/?lang=ru_RU&apikey=9ed776f3-9d77-4a32-9fa9-e9f5719a5573"-->
    <!--            type="text/javascript"></script>-->


    <section class="contact container">
        <div class="second__container">
            <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                "AREA_FILE_SHOW"   => "file",
                "AREA_FILE_SUFFIX" => "inc",
                "EDIT_TEMPLATE"    => "",
                "PATH"             => SITE_TEMPLATE_PATH . "/includes/title__contacts.php",
            ]); ?>
            <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                "AREA_FILE_SHOW"   => "file",
                "AREA_FILE_SUFFIX" => "inc",
                "EDIT_TEMPLATE"    => "",
                "PATH"             => SITE_TEMPLATE_PATH . "/includes/subtitle__contacts.php",
            ]); ?>
            <hr class="main__line">
            <div class="contact__container">
                <div class="contact__container__info">
                    <div class="contact__container__block">
                        <img src="<?=SITE_TEMPLATE_PATH;?>/images/mail.svg" alt="" class="contact__photo">
                        <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                            "AREA_FILE_SHOW"   => "file",
                            "AREA_FILE_SUFFIX" => "inc",
                            "EDIT_TEMPLATE"    => "",
                            "PATH"             => SITE_TEMPLATE_PATH . "/includes/email__contacts.php",
                        ]); ?>

                    </div>
                    <div class="contact__container__block">
                        <img src="<?=SITE_TEMPLATE_PATH;?>/images/CarsIcon.svg" alt="" class="contact__photo">
                        <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                            "AREA_FILE_SHOW"   => "file",
                            "AREA_FILE_SUFFIX" => "inc",
                            "EDIT_TEMPLATE"    => "",
                            "PATH"             => SITE_TEMPLATE_PATH . "/includes/phone__contacts.php",
                        ]); ?>
                    </div>
                    <div class="contact__container__block">
                        <img src="<?=SITE_TEMPLATE_PATH;?>/images/Time.svg" alt="" class="contact__photo">
                        <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                            "AREA_FILE_SHOW"   => "file",
                            "AREA_FILE_SUFFIX" => "inc",
                            "EDIT_TEMPLATE"    => "",
                            "PATH"             => SITE_TEMPLATE_PATH . "/includes/timeJob__contacts.php",
                        ]); ?>
                    </div>
                    <div class="contact__container__block">
                        <img src="<?=SITE_TEMPLATE_PATH;?>/images/CooperationIcon.svg" alt="" class="contact__photo">
                        <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                            "AREA_FILE_SHOW"   => "file",
                            "AREA_FILE_SUFFIX" => "inc",
                            "EDIT_TEMPLATE"    => "",
                            "PATH"             => SITE_TEMPLATE_PATH . "/includes/adress__contact.php",
                        ]); ?>
                    </div>
                </div>
                <div class="contact-map">

                    <iframe src="https://yandex.ru/map-widget/v1/?ll=29.931595%2C59.821086&oid=100303226296&ol=biz&z=15"
                            frameborder="0" allowfullscreen="true"
                            style="width:100%; height:100%; position:relative; border: 0"></iframe>

                </div>
            </div>
        </div>
    </section>


<!--    <div id="map"></div>-->
    <!--script type="text/javascript">
        ymaps.ready(init);
        function init() {
            var myMap = new ymaps.Map('map', {
                center  : [59.820761, 29.928240],
                zoom    : 12,
                controls: []
            }, {
                searchControlProvider: 'yandex#search'
            });

            var placemark = new ymaps.Placemark(myMap.getCenter(), {
                // Зададим содержимое заголовка балуна.
                balloonContentHeader: '<a href = "https://elar.group/">Elar</a><br>' +
                    '<span class="description">Низинское сельское поселение, <br>деревня Владимировка, <br>ул. Березовая, стр.12</span>',
                // Зададим содержимое основной части балуна.
                balloonContentBody: '' +
                    '<a href="tel:+78124678620">+7 (812) 467-86-20</a><br/>',
                // Зададим содержимое нижней части балуна.
                // balloonContentFooter: 'Информация предоставлена:<br/>OOO "Рога и копыта"',
                // Зададим содержимое всплывающей подсказки.
                hintContent: 'Система ресурсов'
            });
            // Добавим метку на карту.
            myMap.geoObjects.add(placemark);
            // Откроем балун на метке.
            placemark.balloon.open();
        }
    </script-->
    <style>
        #map {
            width: 100%;
            height: 476px;
            padding: 0;
            margin: 0;
        }

        .description {
            display: block;

            font-size: 13px;
            line-height: 17px;
        }

        .contact__text-name, .contact__text-adress {
            font-size: 20px;
            font-weight: 600;
            line-height: 120%;
        }

        .second__container {
            max-width: 1160px;
            width: 100%;
            margin: 0 auto;
        }

        .contact-map iframe {
            height: 476px;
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

        .contact__container__block img {
            margin-left: 0;
        }

        .contact {
            margin-top: 30px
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
        }

        .title {
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 49px;
            font-weight: 700;
            line-height: 67px;
            letter-spacing: 2%;
            text-align: left;
            margin-bottom: 39px;
        }

        .main__title-midle {
            font-weight: 500;
            font-size: 30px;
            line-height: 41px;
        }

        .contact__container__info {
            display: flex;
            flex-direction: column;
            grid-gap: 10px;
            width: 100%;
        }

        .contact__container {
            display: flex;
            grid-gap: 20px;
            margin-top: 48px;
            justify-content: space-between;
        }

        .contact-map {
            max-width: 570px;
            width: 100%;
            height: 476px;
            box-sizing: border-box;
            border: 1.5px solid rgb(80, 80, 80);
            border-radius: 20px;
            overflow: hidden;
        }

        .contact-map div {
            border-radius: 30px;
            height: 100%;
            border-radius: 20px;
        }

        .top-block-wrapper {
            display: none;
        }

        .contact__container__block {
            border-radius: 20px;
            background: rgb(249, 249, 249);
            max-width: 570px;
            width: 100%;
            display: flex;
            align-items: center;
            padding: 27px 0;
            padding-left: 20px;

        }

        .contact__text a {
            color: rgb(0, 0, 0);
            text-decoration: underline;
        }

        .contact__text {
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 600;
            line-height: 120%;
            margin: 0;
            letter-spacing: 2%;
            text-align: left;
            max-width: 428px;
            width: 100%;
        }

        .contact__text-small {
            color: rgb(0, 0, 0);
            display: inline;
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 300;
            line-height: 120%;
            letter-spacing: 2%;
            text-align: left;
            margin-left: 3px;
        }

        .contact__text-middle {
            color: rgb(0, 0, 0);
            display: inline;
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 400;
            line-height: 120%;
            letter-spacing: 2%;
            text-align: left;
            margin-left: 3px;
        }

        .contact__photo {
            margin-right: 28px;
        }

        .contact__text-underline {
            text-decoration: underline;
        }

        .contact__text-weight {
            font-weight: 500;
        }

        .contact-map iframe {
            height: 100%;
            border-radius: 20px;
        }

        @media (max-width: 1085px) {
            .contact__container__block {
                padding-right: 20px;
            }
        }

        @media (max-width: 1024px) {
            .contact__container {
                flex-direction: column;
            }

            .contact__container__block {
                max-width: 100%;
            }

            .contact-map {
                max-width: 100%;
                height: 476px;
            }
        }

        @media (max-width: 768px) {
            .title {
                font-size: 36px;
                line-height: 49px;
                margin-bottom: 25px;
            }

            .contact__text a {
                text-decoration: none;
            }

            .main__title-midle {
                font-size: 20px;
                font-weight: 600;
                line-height: 27px;
            }

            .contact__container {
                margin-top: 25px;
            }

            .contact__text {
                font-size: 18px;
            }

            .contact__text-underline {
                text-decoration: none;
            }

            .contact__photo {
                width: 30px;
                height: 30px;
            }

            .contact-map {
                height: 421px;
            }

            .contact__text-data {
                text-decoration: none;
            }
        }

        @media (max-width: 680px) {
            .contact-map {
                height: 381px;
            }

        }


        @media (max-width: 560px) {
            .contact-map {
                height: 301px;
            }
        }

        @media (max-width: 480px) {
            .contact__text a {
                text-decoration: underline;
            }

            .title {
                font-size: 24px;
                font-weight: 700;
                line-height: 33px;
                margin-bottom: 15px;
            }

            .main__title {
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }

            .contact__photo {
                width: 25px;
                height: 25px;
                margin-right: 18px;
            }

            .contact__text {
                font-size: 14px;
                font-weight: 700;
            }

            .contact__text-small {
                font-size: 14px;
                text-decoration: underline;
            }

            .contact__text-middle {
                font-size: 14px;
                font-weight: 400;
            }

            .contact__text-data {
                text-decoration: none;
                font-size: 14px;
                font-weight: 400;
            }

            .contact__text-name {
                font-size: 14px;
                font-weight: 700;
                line-height: 19px;
                display: block;
                margin-bottom: -10px;
            }

            .contact__text-adress {
                font-size: 14px;
                font-weight: 700;
                padding-bottom: 3px;
                line-height: 30px;
            }

            .contact-map {
                height: 260px;
            }

            .contact__container__block {
                padding: 15px 28px;
            }
        }

        @media (max-width: 330px) {
            .title {
                margin-bottom: 10px;
            }

            .contact__photo {
                margin-right: 7px;
            }

            .contact__text {
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }

            .contact__text-underline {
                text-decoration: underline;
            }

            .contact__text-middle {
                font-weight: 300;
            }

            .contact__text-name {
                font-size: 14px;
                font-weight: 600;
                line-height: 18px;
                height: 32px;
                display: block;
            }

            .contact__text-data {
                font-size: 14px;
                font-weight: 300;
                line-height: 120%;
            }

            .contact__photo {
                width: 23px;
                height: 23px;
                margin-right: 21px;
            }

            .contact__text-adress {
                font-size: 14px;
                font-weight: 600;
                line-height: 30px;

            }

            .contact-map {
                height: 260px;
            }

            .contact__container__block {
                padding 15px 19px !important;
            }
        }
    </style>

<? require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/footer.php"); ?>