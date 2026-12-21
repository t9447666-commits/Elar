<?
require($_SERVER["DOCUMENT_ROOT"]."/bitrix/header.php");

$APPLICATION->SetPageProperty("HIDETITLE", "Y");
$APPLICATION->SetPageProperty("WIDE_PAGE", "Y");
$APPLICATION->SetPageProperty("HIDE_LEFT_BLOCK", "Y");
$APPLICATION->SetTitle("оплата и доставка");
?>


<?$APPLICATION->IncludeComponent(
	"uplab:tilda",
	".default",
	Array(
		"COMPONENT_TEMPLATE" => ".default",
		"COMPOSITE_FRAME_MODE" => "A",
		"COMPOSITE_FRAME_TYPE" => "DYNAMIC_WITH_STUB_LOADING",
		"NOJQ" => "N",
		"PAGE" => "32731899",
		"PROJECT" => "6528383",
		"STOP_CACHE" => "N"
	)
);?>


<?/*
<center>
<div class="color_block">
<p><img src="https://sun9-82.userapi.com/c237331/u286834653/docs/d20/359dc479281e/banner_delivery.png?extra=-T0CV2mW0mY
X7wa3dJrdgeYOdBQmNwczbWTRvC_4l57uN2PSv5jDQW18RiBAA99BaKprZpWQcVbeSg98R2j7egh6sIkDGjFmyPqs10lYpcW05m9NA3gm0PQDQ73eXHrU7aT3xQS4Qsl0YKj3I9ToW0Uv" alt="elar"></p>
<br>
<script type="text/javascript" charset="utf-8" async src="https://api-maps.yandex.ru/services/constructor/1.0/js/?um=constructor%3A7f39943396f2e
e253b8b475b5138da51a7b0dcbcf4945d5a5e9741111a3dbfa0&amp;width=100%25&amp;height=330&amp;lang=ru_RU&amp;scroll=true"
width="1031" height="400" frameborder="0"></script>
<h2 class="no-top-space">Доставку в другие регионы мы осуществляем с помощью наших партнеров:</h2>
<p><img src="https://seokazan.ru/wp-content/uploads/2022/03/300-cdek.png" alt="сдэк" > 
<img style="vertical-align: middle;" src="https://seeklogo.com/images/P/Post_Of_Russia-logo-FCE4F6C50A-seeklogo.com.gif" alt="пр"><margin middle> 
<img src="https://seokazan.ru/wp-content/uploads/2022/03/300-del.png" alt="дл" >
<img src="https://papik.pro/uploads/posts/2022-01/1643613765_43-papik-pro-p-boksberri-logotip-48.png" alt="бб" >
	<p>С помощью наших парнеров, компания ELAR имеет возможность доставки абсолютно в любой регион.</p>
	<p>Наши партнеры являются одними из самых надеждых транспортных компаний в России, а так же одной из самых быстрых почтовых доставок, что обеспечит поставку точно в срок.</p>
		<p> Подробнее об отправке и статусе вашего заказа можно узнать обратившись к нашим менеджерам </p>

	<H1>Условия оплаты</H1>
		<p>Вы можете выбрать один из трёх вариантов оплаты:</p>
<h3>Оплата наличными</h3>
<p><img src="https://cdn-icons-png.flaticon.com/128/4293/4293548.png" alt="Наличные" ></p>
<p>При выборе варианта оплаты наличными, вы дожидаетесь приезда курьера и передаёте ему сумму за товар в рублях. Курьер предоставляет товар, который можно осмотреть на предмет повреждений, соответствие указанным условиям. Покупатель подписывает товаросопроводительные документы, вносит денежные средства и получает чек.</p>
<p>Также оплата наличными доступна при самовывозе из магазина или оплаты по почте.</p>
<h3>Безналичный расчёт</h3>
<p><img src="https://cdn-icons-png.flaticon.com/128/1087/1087117.png" alt="Безналичный расчет" ></p>
<p>При оформлении заказа в корзине вы можете выбрать вариант безналичной оплаты. Мы принимаем карты Visa, МИР и Master Card. Чтобы оплатить покупку, вас перенаправит на сервер системы ASSIST, где вы должны ввести номер карты, срок действия, имя держателя.</p>
	<p>Безналичная оплата является одним из самых удобных и надежных способов оплаты, ни один мошенник не сможет получить ваши данные, так как мы работаем через систему защиты 3D secure.</p>

<h3>Электронные системы</h3>
<p><img src="https://cdn-icons-png.flaticon.com/128/3532/3532022.png" alt="Электронные системы" ></p>
<p>Для оплаты вы можете воспользоваться одной из электронных платёжных систем:</p>
<ul>
	<li>
		Оплата по Счету
	</li>
	<li>
		Тинькофф банк
	</li>
</ul>   */?><?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>