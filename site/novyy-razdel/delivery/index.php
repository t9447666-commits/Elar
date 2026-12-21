<?
require($_SERVER["DOCUMENT_ROOT"]."/bitrix/header.php");
$APPLICATION->SetPageProperty("HIDE_LEFT_BLOCK", "Y");
$APPLICATION->SetTitle("Доставка и Оплата");
?>
    <section class="delivery">
        <div class="second__container">
            <h1 class="delivery__title">Доставка и оплата</h1>
            <h2 class="delivery__main__title main__title main__title-midle">Минимальная сумма заказа</h2>
            <hr class="main__line">
            <div class="delivery__block">
                <div class="delivery__himself">
                    <span class="type__payment__block__text-700">Самовывоз:</span> минимальная сумма заказа <span class="type__payment__block__text-600">500 р.</span> с учетом скидок.
                </div>
                <div class="delivery__himself">
                    <span class="type__payment__block__text-700">Доставка курьером Elar по СПб:</span> минимальная сумма заказа <span class="type__payment__block__text-600">500 р.</span> с учетом скидок.
                </div>
                <div class="delivery__himself">
                    При оформлении заказа на <span class="type__payment__block__text-700">5000 р.</span> доставка бесплатная.
                </div>
                <div class="delivery__himself">
                    <span class="type__payment__block__text-700">Доставка по СПБ курьером Яндекс –</span> минимальная сумма заказа <span class="type__payment__block__text-600">500 р.</span>
                </div>
                <div class="delivery__himself">
                    <span class="type__payment__block__text-700">Доставка транспортной компанией по всей России:</span> минимальная сумма заказа <span class="type__payment__block__text-600">5000 р.</span> с учетом скидок.
                </div>
            </div>
            <h2 class="delivery__main__title main__title main__title-midle">Способы доставки</h2>
            <hr class="main__line delivery__line">
            <div class="type__deivery">
                <div class="type__deivery__block">
                    <img src="/bitrix/templates/aspro_max/images/Vector (1).svg" alt="" class="type__deivery__block__img">
                    <div>
                        Курьером Elar по СПб
                    </div>
                    <div class="type__deivery__block__sub">
                        Доставка по г. Санкт-Петербургу 1-2 рабочих дня: доставка курьером Elar. доставка курьером Яндекс.
                    </div>
                </div>
                <div class="type__deivery__block">
                    <img src="/bitrix/templates/aspro_max/images/Frame 18.svg" alt="" class="delivery__free">
                    <img src="/bitrix/templates/aspro_max/images/Vector.svg" alt="" class="type__deivery__block__img">
                    <div class="type__deivery__block__title">
                        Самовывоз со склада Лен. области
                    </div>
                    <div class="type__deivery__block__sub">
                        Берёзовая ул., 12, д. Владимировка (Ропшинское шоссе).
                    </div>
                </div>
                <div class="type__deivery__block">
                    <img src="/bitrix/templates/aspro_max/images/TransportCompany.svg" alt="" class="type__deivery__block__img">
                    <div class="type__deivery__block__title">
                        Транспортной компанией
                    </div>
                    <div class="type__deivery__block__sub">
                        Мы доставляем по всей России. Любым удобным способом: «CDEK», «Почта России», «Деловые Линии» и «Boxberry»
                    </div>
                </div>
            </div>
            <h2 class="delivery__main__title main__title main__title-midle">Оплата</h2>
            <hr class="main__line delivery__line">
            <div class="order__subtitle">
                Оплата на сайте:
            </div>
            <div class="type__payment">
                <div class="type__payment__block">
                    <img src="/bitrix/templates/aspro_max/images/wpf_bank-cards.svg" alt="" class="type__payment__block__img">
                    <div class="type__payment__block__text">
                        <span class="type__payment__block__text-600">Безналичный расчет:</span> Мы принимаем карты Visa, МИР и Master Card
                    </div>
                </div>
                <div class="type__payment__block">
                    <img src="/bitrix/templates/aspro_max/images/material-symbols_credit-score-outline-rounded.svg" alt="" class="type__payment__block__img">
                    <div class="type__payment__block__text">
                        <span class="type__payment__block__text-600">Электронные системы:</span> Оплата по Счету Тинькофф банк
                    </div>
                </div>
            </div>
            <div class="kuerar">
                Оплата при получении заказа курьеру Elar. Данный способ оплаты возможен только для доставке по Санкт-Петербургу курьером Elar.
            </div>
            <div class="type__payment__block type__payment__block-width">
                <img src="/bitrix/templates/aspro_max/images/wpf_bank-cards.svg" alt="" class="type__payment__block__img">
                <div class="type__payment__block__text">
                    <span class="type__payment__block__text-600">Безналичный расчет:</span> Мы принимаем карты Visa, МИР и Master Card
                </div>
            </div>
        </div>
    </section>
    <style>
        .second__container{
            max-width: 1190px;
            width: 100%;
            margin: 0 auto;
            padding: 0px;
        }
        .top-block-wrapper{
            display:none;
        }
        .main__sub{
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 500;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: left;
            margin-top: 43px;
        }

        .main__title{
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 32px;
            font-weight: 600;
            line-height: 44px;
            letter-spacing: 2%;
            text-align: left;
            margin-bottom: 20px;
        }

        .main__line{
            width:100%;
            height: 1px;
            background: rgb(254, 111, 0);
            color: rgb(254, 111, 0);
            border: none;
        }

        .orange__button{
            color: rgb(255, 255, 255);
            font-family: "Open Sans";
            font-size: 18px;
            font-weight: 500;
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
        ul{
            margin: 0px;
        }
        ul:not([id*=bx_])>li:before{
            content:"";
        }
        ul>li{
            margin: 0px;
        }
        ._flex{
            display:flex;
            justify-content: space-between;
        }
        .delivery__title{
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 49px;
            font-weight: 600;
            line-height: 67px;
            letter-spacing: 2%;
            text-align: left;
            margin-bottom: 49px;
            margin-top: 30px!important;
        }

        .delivery__himself{
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 300;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: left;
        }

        .delivery__block{
            margin-top: 48px;
            margin-bottom: 38px;
        }

        .list{
            list-style: disc;
        }
        .type__deivery__block:first-child .type__deivery__block__sub{
            max-width: 280px;
        }
        .type__deivery{
            margin-top: 48px;
            display: flex;
            grid-gap: 25px;
            margin-bottom: 48px;
        }

        .type__deivery__block{
            box-sizing: border-box;
            border: 1px solid rgb(254, 111, 0);
            border-radius: 20px;
            background: rgb(255, 255, 255);
            max-width: 370px;
            width: 100%;
            height: 283px;
            padding: 0 20px;
            padding-top: 35px;
            display: flex;
            flex-direction: column;
            align-items: center;
        }


        .delivery__free{
            display:none;
        }
        .type__deivery__block__title{
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 600;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: center;
            margin-bottom: 15px;
        }

        .type__deivery__block__sub{
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 300;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: center;
        }

        .type__deivery__block__img{
            margin-bottom: 13px;
        }

        .order__subtitle{
            margin-top: 21px;
            margin-bottom: 20px;
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 600;
            line-height: 27px;
            letter-spacing: 0%;
            text-align: left;
        }

        .type__payment{
            display: flex;
            justify-content: space-between;
            grid-gap: 20px;
        }

        .type__payment__block{
            max-width: 567px;
            width: 100%;
            height: 240px;
            border-radius: 20px;
            background: rgb(249, 249, 249);
            display: flex;
            align-items: center;
            flex-direction: column;
            justify-content: center;
            padding-top: 43px;
            grid-gap: 12px;
        }

        .type__payment__block__text{
            color: rgb(0, 0, 0);
            font-family:"Open Sans";
            font-size: 20px;
            font-weight: 300;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: center;
            max-width: 255px;
        }
        .type__payment__block-width{
            max-width: 100%;
        }
        .kuerar{
            max-width: 1040px;
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 300;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: left;
            margin-top: 47px;
            margin-bottom: 21px;
        }
        .kuerar span{
            font-weight: 600;
        }
        .type__payment__block__text-600{
            font-weight: 500;
        }
        .type__payment__block__text-700{
            font-weight: 600;
        }


        .delivery__free{
            position: absolute;
            right: 25px;
            top: 15px;
        }
        @media(max-width: 1126px){
            .type__deivery__block__sub{
                font-size: 16px;
            }
            .type__deivery__block__title{
                font-size: 17px;
                margin-bottom: 8px;
            }
            .list{
                list-style: none;
            }
        }
        @media(max-width: 1024px){
            .delivery__block{
                margin-top: 30px;
                margin-bottom: 35px;
            }
            .type__payment__block__text-700{
                font-weight: 500;
            }
        }
        @media(max-width: 952px){
            .type__deivery{
                flex-direction: column;
            }
            .type__deivery__block{
                max-width: 100%;
                height: 170px;
                padding-top: 19px;
            }
            .delivery__block{
                margin-top: 25px;
            }
            .type__payment__block__text{
                font-size: 16px;
            }
            .type__payment__block__text-bold{
                font-size: 20px;
            }
            .delivery__title{
                font-size: 36px;
                margin-bottom: 25px;
            }
            .delivery__main__title{
                font-size: 25px;
            }
            .type__deivery{
                margin: 36px 0;
            }
            ul{
                display: inline;
            }
            .list{
                display: inline;
            }
            .type__deivery__block:first-child .type__deivery__block__sub{
                max-width: 100%;
            }
            .delivery__free{
                display: block;
            }
            .type__payment__block__text-600{
                font-weight: 300;
            }
            .type__payment__block .type__payment__block__text-600{
                font-weight: 500;
                font-size: 20px;
            }
            .type__payment__block__text{
                max-width: 248px;
            }
            .kuerar{
                font-size: 16px;
                margin: 21px 0;
            }
            .delivery__himself{
                font-size: 17px;
            }
        }

        @media(max-width: 570px){
            .type__deivery__block__img{
                width: 36px;
                height: 25px;
                margin-bottom: 7px;
            }
            .type__deivery__block__title{
                line-height: 16px;
            }
            .delivery__main__title{
                font-size: 20px;
                font-weight: 500;
                line-height: 27px;
            }
            .type__payment__block__text-bold{
                font-size: 17px;
            }
            .delivery__himself{
                font-size: 17px;
            }
        }

        @media(max-width: 480px){
            .type__payment{
                flex-direction: column;
                padding-top: 0px;
            }
            .type__deivery__block__title{
                font-size: 15px;
            }
            .type__payment__block{
                padding-top: 0px;
            }
            .delivery__free{
                display: none;
            }
            .delivery__main__title{
                font-size: 20px;
                font-weight: 500;
                line-height: 27px;
            }
            .delivery__title{
                font-size: 24px;
                font-weight: 600;
                line-height: 33px;
                margin-bottom: 18px;
            }
            .delivery__block{
                margin-top: 18px;
                margin-bottom: 18px;
            }
            .delivery__himself{
                font-size: 14px;
                line-height: 20px;
            }
            .type__deivery__block__sub{
                font-size: 14px;
                font-weight: 300;
                line-height: 120%;
            }
            .type__deivery__block__title{
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }
            .type__deivery__block{
                height: 135px;
            }
            .order__subtitle{
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }
            .type__payment__block{
                height: 150px;
            }
            .type__payment__block__img{
                width: 44px;
                height: 46px;
            }
            .type__payment__block .type__payment__block__text-600{
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }
            .type__payment__block__text{
                font-size: 14px;
                font-weight: 300;
                line-height: 120%;
                max-width: 250px;

            }
            .kuerar{
                font-size: 14px;
                line-height: 19px;
                max-width: 380px;
            }
            .type__payment__block .type__payment__block__text-600{
                margin-bottom: 5px;
                display: block;
            }

        }

        @media(max-width: 410px){
            .type__deivery__block__sub{
                line-height: 20px;
            }
            .type__deivery__block{
                padding-top: 9px;
            }
        }

        @media(max-width: 320px){
            .delivery__title{
                font-size: 24px;
                font-weight: 600;
                line-height: 33px;
                margin-bottom: 18px;
            }
            .delivery__main__title{
                font-size: 15px;
                font-weight: 500;
                line-height: 20px;
            }
            .type__deivery__block:nth-child(3){
                height: 147px;
            }
            .type__deivery__block{
                padding: 0;
                padding-top: 11px;
            }
            .type__deivery{
                margin: 12px 0;
                margin-bottom: 30px;
            }
            .type__deivery__block__title{
                margin-bottom: 0;
            }
            .delivery__himself,.type__payment__block__text-bold{
                font-size: 14px;
            }
            .type__payment__block{
                padding-top: 0px;
                height: 150px;
            }
            .type__deivery__block__sub{
                font-size: 14px;
            }
            .type__deivery__block__title{
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }
            .type__payment__block__text{
                font-size: 14px;
            }
            .delivery__block{
                margin: 15px 0 ;
            }
        }
    </style><br><?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>