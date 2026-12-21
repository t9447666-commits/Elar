<?php
if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) die();


function getDeliveryMethods()
{
    $deliveryMethods[] = [
        'id' => 51,
        'selected' => false,
        'code' => 'transportCompany',
        'title' => 'Транспортной компанией',
        'text' => 'Мы доставляем по всей России любым удобным способом: <br>  «CDEK», «Почта России», «Деловые Линии» и «Boxberry»',
        'message' => 'Стоимость рассчитывается по тарифу транспортной компании. <br> Стоимость доставки оплачивает покупатель при получении товара. <br>  До терминала транспортной компании доставка бесплатная. ',
        'price' => [
            'text' => 'Оплачивается в транспортной компании',
        ]
    ];

    $deliveryMethods[] = [
        'id' => 52,
        'selected' => false,
        'code' => 'pickupLenRegion',
        'title' => 'Самовывоз со склада Ленинградской области',
        'text' => 'Адрес склада: Берёзовая ул., 12, д. Владимировка (Ропшинское шоссе). <br> Стоимость: бесплатно ',
        'message' => '',
        'price' => [
            'text' => 'Оплачивается в транспортной компании',
        ]
    ];

    $deliveryMethods[] = [
        'id' => 53,
        'selected' => false,
        'code' => 'courierLenRegion',
        'title' => 'Доставка курьером по Санкт-Петербургу',
        'text' => 'Стоимость: бесплатно до подъезда.',
        'message' => '',
        'price' => [
            'text' => 'Оплачивается в транспортной компании',
        ]
    ];

    return $deliveryMethods;
}

function getPaymentMethods()
{
    $getPaymentMethods[] = [
        'id' => 8,
        'selected' => false,
        'personType' => 'fiz',
        'code' => 'sbp',
        'title' => 'СБП',
        'image' => '/local/components/elar/order.checkout/templates/.default/img/spb.png',
        'text' => '',
        'message' => 'Вы оплачивается только стоимость товара.<br><b>Стоимость доставки оплачивается при получении</b> в транспортной компании.',
    ];

    $getPaymentMethods[] = [
        'id' => 9,
        'selected' => false,
        'personType' => 'fiz',
        'code' => 'onlineCard',
        'title' => 'Картой на сайте',
        'image' => "/local/components/elar/order.checkout/templates/.default/img/visa.png",
        'text' => '',
        'message' => 'Вы оплачивается только стоимость товара.<br><b>Стоимость доставки оплачивается при получении</b> в транспортной компании.',
    ];

    $getPaymentMethods[] = [
        'id' => 1,
        'selected' => false,
        'personType' => 'fiz',
        'code' => 'cash',
        'title' => 'При получении',
        'image' => '/local/components/elar/order.checkout/templates/.default/img/operator.png',
        'text' => 'Заказать расчет стоимости доставки у оператора и  получения расчета оплатить заказ. ',
        'message' => '',
    ];

    $getPaymentMethods[] = [
        'id' => 7,
        'selected' => false,
        'personType' => 'legal',
        'code' => 'invoice',
        'title' => 'Оплата по счету',
        'image' => '/local/components/elar/order.checkout/templates/.default/img/invoice.png',
        'text' => 'Вы оплачивается только стоимость товара.<br>Стоимость доставки оплачивается при получении в транспортной компании.',
        'message' => '',
    ];

    return $getPaymentMethods;
}

function getDeliveryTransportMethods()
{
    $deliveryTransportMethods[] = [
        'selected' => false,
        'code' => 'sdek',
        'img' => '/local/components/elar/order.checkout/templates/.default/img/sdek2.png',
        'title' => 'CDEK',
    ];

    $deliveryTransportMethods[] = [
        'selected' => true,
        'code' => 'potcshtaRossii',
        'img' => '/local/components/elar/order.checkout/templates/.default/img/pr2.png',
        'title' => 'Почта России',
    ];

    $deliveryTransportMethods[] = [
        'selected' => false,
        'code' => 'delovyiLinii',
        'img' => '/local/components/elar/order.checkout/templates/.default/img/dl2.png',
        'title' => 'Деловые Линии',
    ];

    $deliveryTransportMethods[] = [
        'selected' => false,
        'code' => 'boxberry',
        'img' => '/local/components/elar/order.checkout/templates/.default/img/logo-boxberry.png',
        'title' => 'Boxberry',
    ];

    $deliveryTransportMethods[] = [
        'selected' => false,
        'code' => 'operatorInfo',
        'img' => '/local/components/elar/order.checkout/templates/.default/img/payment-cash.png',
        'title' => 'Связаться с оператором и выбрать транспортную компанию',
    ];


    return $deliveryTransportMethods;
}

function getDeliveryTransportTimes()
{
    $deliveryTransportTimes[] = '8:00-09:00';
    $deliveryTransportTimes[] = '9:00-10:00';
    $deliveryTransportTimes[] = '10:00-11:00';
    $deliveryTransportTimes[] = '11:00-12:00';
    $deliveryTransportTimes[] = '12:00-13:00';
    $deliveryTransportTimes[] = '13:00-14:00';
    $deliveryTransportTimes[] = '14:00-15:00';
    $deliveryTransportTimes[] = '15:00-16:00';
    $deliveryTransportTimes[] = '16:00-17:00';
    $deliveryTransportTimes[] = '17:00-18:00';
    $deliveryTransportTimes[] = '18:00-19:00';
    $deliveryTransportTimes[] = '19:00-20:00';

    return $deliveryTransportTimes;
}

function getMinSum()
{
    return [
        'fiz' => [
            'value' => 1000,
            'transportCompanyValue' => 5000,
            'text' => '',
        ],
        'legal' => [
            'value' => 10000,
            'text' => 'Минимальная сумма заказа для юридических лиц <span>10 000 ₽</span> <br> Для продолжения оформления заказа добавьте, пожалуйста товары.',
        ]
    ];
}

function getPhone($phone)
{
    $phone = trim($phone);

    return strtr($phone, ['+' => '', '(' => '', ')' => '', ' ' => '', '-' => '']);
}

function getUser()
{
    global $USER;

    $user = CUser::GetByID(
        $USER->GetID()
    )->Fetch();


    $user = [
        'id' => (int)$user['ID'],
        'email' => $user['EMAIL'],
        'phone' => getPhone($user['PERSONAL_PHONE']),
        'name' => $user['NAME'],
        'lastName' => $user['LAST_NAME'],
        'patronymic' => $user['SECOND_NAME'],
        'companyName' => $user['WORK_COMPANY'],
        'inn' => $user['UF_INN'],
        'kpp' => $user['UF_KPP'],
    ];


    return $user;
}


$arResult['deliveryMethods'] = getDeliveryMethods();
$arResult['paymentMethods'] = getPaymentMethods();
$arResult['deliveryTransportMethods'] = getDeliveryTransportMethods();
$arResult['deliveryTransportTimes'] = getDeliveryTransportTimes();
$arResult['minSum'] = getMinSum();
$arResult['user'] = getUser();

$this->IncludeComponentTemplate();
