<?
require($_SERVER["DOCUMENT_ROOT"]."/bitrix/header.php");
$APPLICATION->SetPageProperty("HIDE_LEFT_BLOCK", "Y");
$APPLICATION->SetPageProperty("HIDETITLE", "Y");
$APPLICATION->SetTitle("Title");
use Bitrix\Sale;
$basket = Sale\Basket::loadItemsForFUser(Sale\Fuser::getId(), Bitrix\Main\Context::getCurrent()->getSite());
$price = $basket->getPrice();
$fullPrice = $basket->getBasePrice();
$weight_all = $basket->getWeight();
$basketItems = $basket->getBasketItems();

?><section class="cart">
        <div class="second__container">
            <a href="#" class="cart__button__prev"><img src="<?=SITE_TEMPLATE_PATH?>/images/ArrowLeft.svg" alt="">Назад</a>
            <div class="cart__container">
                <div class="cart__block">
                    <div class="cart__title__container">
                        <h1 class="cart__title">Корзина</h1>
                        <button class="cart__remove__all"><img src="<?=SITE_TEMPLATE_PATH?>/images/Group.svg" alt="">Удалить всё</button>
                    </div>
                    <hr class="main__line">
                    <div class="icons__menu">
                        <button class="cart__remove__all"><img src="<?=SITE_TEMPLATE_PATH?>/images/PrintIcon.svg" alt="">Распечатать</button>
                        <button class="cart__remove__all"><img src="<?=SITE_TEMPLATE_PATH?>/images/ShareIcon.svg" alt="">Поделиться</button>
                    </div>
                    <button class="add_tovar"><img src="<?=SITE_TEMPLATE_PATH?>/images/+.svg" alt="">Добавить товар</button>
                    <div class="icons__menu second__menu">
                        <input id="check__all" type="checkbox" class="custom-checkbox">
                        <label class="label_check" for="check__all">
                            Выбрать всё
                        </label>
                        <button class="cart__remove__all"><img src="<?=SITE_TEMPLATE_PATH?>/images/Group.svg" alt="">Удалить выбранные <span class="count">(2)</span></button>
                    </div>
                    <div class="items__container">
						<?foreach ($basket as $item) {
							$name = $item->getField('NAME');
							$weight = $item->getField('WEIGHT');
							$fullprice = $item->getFinalPrice();
							$priceItem = $item->getPrice();
							$d = $item->getPropertyCollection();
							$g = $item->getField('PRICE');
							$ID= $item->getProductId();

							$basketPropertyCollection = $item->getPropertyCollection();
							$quantity = $item->getQuantity();
					/*		$my_elements = CIBlockElement::GetList (
							Array("ID" => $ID),
							Array("IBLOCK_ID" => 128),
							false,
							false,
							Array( )
							);

							while($obElement = $my_elements->GetNextElement()) {
								// это массив полей товара
								$fields = $obElement->GetFields();
								// это массив свойств товара
								$properties = $obElement->GetProperties();
							}
*/

						?>
						<div class="item">
                            <div class="item__check">
                                <input id="check__all1" type="checkbox" class="custom-checkbox">
                                <label class="label_check" for="check__all1">
                                </label>
                            </div>
                            <img src="<?=CFile::GetPath($fields["PREVIEW_PICTURE"])?>" alt="" class="item__img">
                            <div class="item__info">
                                <div class="item__info__container">
                                    <div class="item__info__container__second">
                                        <div class="item__info__container-text">Артикул 83913</div>
                                        <div class="item__info__container__inner">
                                            <img src="<?=SITE_TEMPLATE_PATH?>/images/Subtract.svg" alt="">
                                            <div class="item__info__container-text">Доступно сегодня</div>
                                        </div>
                                    </div>
                                    <img src="<?=SITE_TEMPLATE_PATH?>/images/Vector (4).svg" alt="">
                                </div>
                                <div class="item__name__container">
                                    <h2 class="item__name__container-name"><?=$name?></h2>
                                    <div class="sale">-10 %</div>
                                </div>
                                <div class="item__size__container">
                                    <div class="item__info__container-text size"><?=$weight?> кг</div>
                                    <div class="item__info__container-text size"><?= round($priceItem*0.9,2)?> ₽ за шт.</div>
                                </div>
                                <div class="add_container">
                                    <button class="cart__remove__all"><img src="<?=SITE_TEMPLATE_PATH?>/images/Group.svg" alt="">Удалить</button>
                                    <div class="add__container__inner">
                                        <div class="quantity__container">
                                            <button type="text" class="quantity__container__operator">+</button>
                                            <input type="text" value="<?=$quantity?>" class="quantity__container__counter">
                                            <button type="text" class="quantity__container__operator">-</button>
                                        </div>
                                        <div class="price__container">
                                            <div class="price__container__new"><?=round($fullprice * 0.9,2)?> ₽</div>
                                            <div class="price__container__old"><?=$fullprice?> ₽</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
<?}?>

                    </div>
                </div>
                <div class="order__block">
                    <div class="order__block__container">
                        <div class="order__block__container__text">Вес заказа</div>
                        <div class="order__block__container__border"></div>
                        <div class="order__block__container__text"><?=$weight_all?> кг</div>
                    </div>
                    <div class="order__block__container">
                        <div class="order__block__container__text"><?=array_sum($basket->getQuantityList())?> товара</div>
                        <div class="order__block__container__border"></div>
                        <div class="order__block__container__text"><?=round($price*0.9,2)?> ₽</div>
                    </div>
                    <div class="order__block__container__itog">
                        <div class="order__block__container__itog__text">Итого:</div>
                        <div class="order__block__container__itog__text"><?=round($price*0.9,2)?> ₽</div>
                    </div>
                    <div class="order__block__container">
                        <div class="order__block__container__text orange">Экономия</div>
                        <div class="order__block__container__border"></div>
                        <div class="order__block__container__text orange"><?=round($priceItem*0.1,2)?> ₽</div>
                    </div>
					<div class="required__bock <?if($price < 500):?> show<?endif;?>">
                        <div class="required__bock__right">
                            <div class="required__bock__right__text">Минимальная сумма заказа 500 ₽</div>
                            <div class="required__bock__right__sub">Пожалуйста, добавьте товаров 
                                в корзину</div>
                        </div>
                        <div class="required__bock__left">
							<img src="<?=SITE_TEMPLATE_PATH?>/images/Union (4).svg" alt="">
                        </div>
                    </div>
                    <button class="one__click  <?if($price < 500):?>disabled <?endif;?>">Заказать в 1 клик</button>
                    <a href="https://elar.group/order/" class="order__click <?if($price < 500):?> disabled <?endif;?>">Перейти к оформлению</a>
                </div>
            </div>
        </div>
    </section>
<style>
    img{
        margin: 0px;
    }
    .right_block.wide_{
        width:100%;
    }
    .second__container{
        max-width: 1190px;
        width: 100%;
        margin: 0 auto;
        padding: 0 15px;
    }

    .main__sub{
        color: rgb(0, 0, 0);
        font-family: "Open Sans";
        font-size: 20px;
        font-weight: 600;
        line-height: 27px;
        letter-spacing: 2%;
        text-align: left;
        margin-top: 43px;
    }

    .main__title{
        color: rgb(0, 0, 0);
        font-family: "Open Sans";
        font-size: 32px;
        font-weight: 700;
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

    ._flex{
        display:flex;
        justify-content: space-between;
    }

    .cart{
        margin-top: 50px;
    }

    .cart__button__prev{
        color: rgb(0, 0, 0);
        font-family: 'Open Sans';
        font-size: 16px;
        font-weight: 400;
        line-height: 22px;
        border: none;
        background: none;
        display: flex;
        align-items: center;
        grid-gap: 4px;
    }

    .cart__container{
        display: flex;
        justify-content: space-between;
        margin-top: 34px;
    }

    .cart__title__container{
        display: flex;
        justify-content: space-between;

    }


    .cart__block{
        max-width: 710px;
        width: 100%;
    }
    .cart__title{
        color: rgb(0, 0, 0);
        font-family: 'Open Sans';
        font-size: 32px;
        font-weight: 700;
        line-height: 44px;
    }

    .cart__remove__all{
        color: rgb(144, 144, 144);
        font-family: 'Open Sans';
        font-size: 14px;
        font-weight: 400;
        line-height: 19px;
        padding: 0px;
        border: none;
        cursor: pointer;
        background: none;
        display: flex;
        align-items: center;
        grid-gap: 5px;
    }

    .icons__menu{
        display: flex;
        grid-gap:20px ;
        margin-top: 24px;
    }

    .add_tovar{
        border: 1px dashed rgb(144, 144, 144);
        border-radius: 20px;
        width: 100%;
        height: 100px;
        background: none;
        margin-top: 48px;
        color: rgb(144, 144, 144);
        font-family: "Open Sans";
        font-size: 20px;
        font-weight: 600;
        line-height: 27px;
        letter-spacing: 2%;
        display: flex;
        align-items: center;
        justify-content: center;
        grid-gap: 8px;
        cursor: pointer;
    }
    .second__menu{
        margin-top: 48px;
    }
    .label_check{
        color: rgb(0, 0, 0);
        font-family: 'Open Sans';
        font-size: 16px;
        font-weight: 400;
        line-height: 22px;
        letter-spacing: 2%;
        text-align: left;
        cursor: pointer;
    }
    .custom-checkbox{
        position: absolute;
        z-index: -1;
        cursor: pointer;
        opacity: 0;
    }
    .items__container{
        margin-top: 52px;
    }
    .custom-checkbox+label {
        display: inline-flex;
        align-items: center;
        user-select: none;
    }
    .custom-checkbox+label::before {
        content: '';
        display: inline-block;
        width: 1em;
        height: 1em;
        flex-shrink: 0;
        flex-grow: 0;
        border: 1px solid #adb5bd;
        border-radius: 0.25em;
        margin-right: 0.5em;
        background-repeat: no-repeat;
        background-position: center center;
        background-size: 50% 50%;
    }
    .custom-checkbox:checked+label::before {
        border-color: rgb(254, 111, 0);;
        background-color: rgb(254, 111, 0);;
        background-image: url(<?=SITE_TEMPLATE_PATH?>/images/Vector\ \(3\).svg);
        background-size: 70%;
    }
    /* стили при наведении курсора на checkbox */
    .custom-checkbox:not(:disabled):not(:checked)+label:hover::before {
        border-color: rgb(254, 111, 0);;
    }
    /* стили для активного состояния чекбокса (при нажатии на него) */
    .custom-checkbox:not(:disabled):active+label::before {
        background-color: rgb(254, 111, 0);;
        border-color: rgb(254, 111, 0);;
    }
    /* стили для чекбокса, находящегося в фокусе и не находящегося в состоянии checked */
    .custom-checkbox:focus:not(:checked)+label::before {
        border-color: rgb(254, 111, 0);;
    }
    /* стили для чекбокса, находящегося в состоянии disabled */
    .custom-checkbox:disabled+label::before {
        background-color: rgb(254, 111, 0);;
    }
    .item{
        max-width: 710px;
        width: 100%;
        height: 120px;
        display: flex;
        align-items: center;
        margin-bottom: 30px;
    }
    .item__img{
        box-sizing: border-box;
        border: 1px solid rgb(235, 235, 235);
        border-radius: 20px;
        max-width: 120px;
        width: 100%;
        margin-left: 8px;
    }
    .item__info__container-text{
        color: rgb(144, 144, 144);
        font-family: "Open Sans";
        font-size: 14px;
        font-weight: 300;
        line-height: 19px;
        letter-spacing: 2%;
        text-align: left;
    }
    .item__info__container{
        display: flex;
        align-items: center;
        grid-gap: 20px;
        justify-content: space-between;

    }
    .item__info__container__inner{
        display: flex;
        align-items: center;
        grid-gap: 4px;
    }
    .item__name__container{
        display: flex;
        align-items: center;
        grid-gap: 12px;
        margin-top: 12px;
    }
    .item__name__container-name{
        color: rgb(0, 0, 0);
        font-family: "Open Sans";
        font-size: 16px;
        font-weight: 300;
        line-height: 22px;
        letter-spacing: 2%;
        text-align: left;
    }
    .item__info{
        margin-left: 12px;
        width: 100%;
        margin-top: 6px;
    }
    .sale{
        color: rgb(255, 255, 255);
        font-family: "Open Sans";
        border-radius: 4px;
        background: rgb(254, 111, 0);
        font-size: 12px;
        font-weight: 700;
        width: 49px;
        height: 21px;
        line-height: 21px;
        letter-spacing: 2%;
        text-align: center;
    }
    .order__block{
        border-radius: 20px;
        box-shadow: 0px 0px 20px 0px rgba(147, 147, 147, 0.25);
        background: rgb(255, 255, 255);
        padding: 32px;
        margin-top: 15px;
    }
    .item__size__container{
        display: flex;
        align-items: center;
        margin-top: 12px;
        grid-gap: 20px;
    }
    .quantity__container{
        display: flex;
        grid-gap: 12px;
        align-items: center;
    }
    .add_container{
        display: flex;
        align-items: center;
        justify-content: space-between;
    }
    .quantity__container__operator{
        width: 24px;
        height: 24px;
        border-radius: 4px;
        background: rgba(254, 111, 0, 0.2);
        border: none;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 23px;
        cursor: pointer;
        font-weight: 500;
    }
    .item__info__container-text.size{
        line-height: 10px;
    }
    .price__container__new{
        color: rgb(0, 0, 0);
        font-family: "Open Sans";
        font-size: 24px;
        font-weight: 600;
        line-height: 33px;
        letter-spacing: 2%;
        text-align: left;
    }
    .price__container__old{
        color: rgb(144, 144, 144);
        font-family: "Open Sans";
        font-size: 16px;
        font-weight: 400;
        line-height: 22px;
        letter-spacing: 2%;
        text-decoration: line-through;
        text-align: right;
        padding-right: 10px;
        margin-top: -6px;
    }
    .quantity__container__counter{
        color: rgb(0, 0, 0);
        font-family: "Open Sans";
        font-size: 16px;
        font-weight: 400;
        line-height: 22px;
        letter-spacing: 2%;
        text-align: center;
        outline: none;
        border: none;
        background: none;
        width: 19px;
    }
    .add__container__inner{
        display: flex;
        align-items: center;
        grid-gap: 32px;
    }
    .order__block{
        max-width: 418px;
        width :100%;
    }

    .order__block__container{
        display: flex;
        align-items: end;
        margin-bottom: 20px;
    }
    .order__block__container__text{
        color: rgb(0, 0, 0);
        font-family: "Open Sans";
        font-size: 16px;
        font-weight: 400;
        line-height: 22px;
        letter-spacing: 2%;
        text-align: left;
    }
    .order__block__container__border{
        flex-grow: 1;
        border-bottom: dashed 1px #807f7f;
        margin-bottom: 6px;
        margin-left: 3px;
        margin-right: 3px;
    }
    .order__block__container__itog{
        border-bottom: 1px solid rgb(219, 219, 219);
        display: flex;
        justify-content: space-between;
        margin-top: 50px;
        margin-bottom: 20px;
    }
    .order__block__container__itog__text{
        color: rgb(0, 0, 0);
        font-family: "Open Sans";
        font-size: 24px;
        font-weight: 600;
        line-height: 33px;
        letter-spacing: 2%;
        text-align: left;
    }
    .order__block__container__text.orange{
        color: rgb(254, 111, 0);
    }
    .required__bock{
        max-width: 354px;
        width: 100%;
        height: 142px;
        padding-top: 24px;
        padding-left: 20px;
        padding-right: 20px;
        display: flex;
        border-radius: 20px;
        background: rgb(249, 249, 249);
        align-items: center;
        justify-content: space-between;
        padding-bottom: 24px;
    }
    .required__bock__right__text{
        margin-bottom: 24px;
        color: rgb(0, 0, 0);
        font-family: "Open Sans";
        font-size: 20px;
        font-weight: 600;
        max-width: 244px;
        line-height: 27px;
        letter-spacing: 2%;
        text-align: left;
    }
    .required__bock__right__sub{
        color: rgb(0, 0, 0);
        font-family: "Open Sans";
        font-size: 14px;
        font-weight: 400;
        line-height: 19px;
        letter-spacing: 2%;
        text-align: left;
        max-width: 244px;
    }
    .item__info__container__second{
        display: flex;
        grid-gap: 20px;
    }
    .one__click{
        color: rgb(254, 111, 0);
        font-family: "Open Sans";
        font-size: 16px;
        font-weight: 600;
        line-height: 22px;
        letter-spacing: 2%;
        text-align: center;
        max-width: 354px;
        cursor: pointer;
        width: 100%;
        border: none;
        margin-top: 48px;
        border-radius: 20px;
        background: rgb(249, 249, 249);
        height: 60px;
    }
    .order__click{
        margin-top: 20px;
        display:block;
        border-radius: 20px;
        background: rgb(254, 111, 0);
        color: rgb(255, 255, 255);
        font-family: "Open Sans";
        font-size: 16px;
        max-width: 354px;
        border: none;
        width: 100%;
        height: 60px;
        cursor: pointer;
        font-weight: 600;
        line-height: 22px;
        letter-spacing: 2%;
        text-align: center;
    }
    .disabled{
        margin-top: 20px;
        background: rgb(249, 249, 249);
        color: rgb(219, 218, 218);
        cursor:default;
    }
    .quantity__container__counter{
        border:none!important;
        background: none!important;
    }
    .top-block-wrapper{
        display:none;
    }
    .item__name__container-name{
        margin-bottom: 0px;
    }
    .required__bock{
        display:none;
    }
    .required__bock.show{
        display: flex!important;
    }
    .order__click{
        line-height:60px;
    }
    @media (max-width:1024px) {
        .cart__container{
            flex-direction: column;
            grid-gap: 60px;
        }
        .order__block, .cart__block{
            max-width: 100%;
            margin-top: 0px;
        }
        .disabled{
            margin-top: 0;
        }
        .order__click{
            margin-top: 12px;
        }
        .required__bock{
            max-width:100%;
            justify-content: center;
            grid-gap: 20px;
            margin-top: 48px;
            padding-left: 0;
            height: 98px;
        }
        .required__bock__right__text, .required__bock__right__sub{
            max-width: 390px;
        }
        .required__bock__right__text{
            margin-bottom: 19px;
        }
        .one__click, .order__click{
            max-width:100%;
            display: block;
        }
        .item{
            max-width: 100%;
        }
        .required__bock{
            margin-top: 32px;
        }
        .one__click{
            margin-top: 20px;
        }
    }
    @media(max-width: 480px){
        .cart__title{
            font-size: 24px;
            font-weight: 700;
            line-height: 33px;
        }
        .cart__remove__all{
            font-size: 14px;
            font-weight: 300;
            line-height: 19px;
        }
        .add_tovar{
            margin-top: 23px;
            font-size: 16px;
            font-weight: 600;
            line-height: 22px;
        }
        .second__menu{
            margin-top: 23px;
        }
        .label_check{
            font-size: 14px;
            font-weight: 400;
            line-height: 19px;
        }
        .item__info__container-text{
            font-size: 12px;
            font-weight: 400;
            line-height: 16px;
        }
        .item__name__container-name{
            font-size: 14px;
            font-weight: 400;
            line-height: 19px;
        }
        .quantity__container__operator{
            width: 16px;
            height: 16px;
            font-size: 15px;
        }
        .quantity__container__counter{
            height: 10px;
            font-size: 14px;
            font-weight: 400;
            line-height: 19px;
            width: 17px;
        }
        .quantity__container{
            grid-gap: 8px;
        }
        .price__container__new{
            font-size: 16px;
            font-weight: 700;
            line-height: 22px;
        }
        .price__container__old{
            font-size: 13px;
            padding-right: 4px;
        }
        .item__img{
            max-width: 90px;
        }
        .order__block__container__text{
            font-size: 14px;
            font-weight: 400;
            line-height: 19px;
        }
        .required__bock__right__text{
            font-size: 20px;
            font-weight: 600;
            line-height: 27px;
        }
        .required__bock{
            padding: 20px;
            height: 138px;
        }
        .cart__button__prev{
            font-size: 14px;
            font-weight: 400;
            line-height: 19px;
        }
    }

    @media(max-width: 320px){
        .cart__title{
            font-size: 16px;
            font-weight: 700;
            line-height: 22px;
        }
        .second__menu{
            flex-direction: column;
            grid-gap: 15px;
        }
        .item__info__container{

            grid-gap: 0;
        }
        .item__info__container__second{
            flex-direction: column;
            grid-gap: 3px;
        }
        .item__img {
            max-width: 44px;
        }
        .item__name__container-name{
            max-width:95px;
        }
        .item__name__container{
            margin-top: 7px;
        }
        .add_container{
            flex-direction: column-reverse;
            align-items: flex-start;
        }
        .add__container__inner{
            justify-content: space-between;
            width: 100%;
            margin-top: 10px;
        }
        .order__block__container{
            margin-bottom: 6px;
        }
        .order__block__container__itog__text{
            font-size: 16px;
            font-weight: 700;
            line-height: 22px;
        }
        .order__block{
            padding: 20px;
        }
        .required__bock{
            height: 148px;
            flex-direction: column-reverse;
            grid-gap: 12px;
            margin-top: 20px;
        }
        .required__bock__left img{
            width: 30px;
        }
        .required__bock__right__text{
            font-size: 14px;
            font-weight: 600;
            line-height: 19px;
            text-align: center;
            max-width: 176px;
            margin: 0 auto;
            margin-bottom: 8px;
        }
        .required__bock__right__sub{
            font-size: 12px;
            font-weight: 400;
            line-height: 16px;
            margin: 0 auto;
            text-align: center;
            max-width: 176px;
        }
        .one__click, .order__click{
            height: 40px;
            font-size: 14px;
            font-weight: 600;
            line-height: 19px;
        }
        .sale{
            width: 44px;
            height: 19px;
            font-size: 10px;
            font-weight: 700;
            line-height: 20px;
        }
    }
</style>
<?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>