<?php

use Bitrix\Main\Loader;

require $_SERVER['DOCUMENT_ROOT'] . '/bitrix/modules/main/include/prolog_before.php';



$personType = trim($_POST['personType']);



$data = [

    'userId' => (int)$_POST['userId'],

    'paymentMethodId' => $_POST['selected']['paymentMethod']['id'],

    'deliveryMethodId' => $_POST['selected']['deliveryMethod']['id'],

    'deliveryMethodCode' => $_POST['selected']['deliveryMethod']['code'],

    'deliveryTime' => $_POST['selected']['deliveryAddressInfo']['deliveryTime'],

    'deliveryPrice' => (int)$_POST['courierDeliveryCost'],

    'deliveryTransportCompany' => $_POST['selected']['deliveryTransportCompany']['title'],

    'deliveryPointAddress' => trim($_POST['selected']['deliveryAddressInfo']['pointAddress']),

    'deliveryAnyBuyer' => $_POST['selected']['deliveryAddressInfo']['deliveryAnyBuyer'] == 'true',

    'deliveryAnyBuyerName' => trim($_POST['selected']['deliveryAddressInfo']['deliveryAnyBuyerName']),

    'deliveryAnyBuyerPhone' => (int)$_POST['selected']['deliveryAddressInfo']['deliveryAnyBuyerPhone'],

    'deliveryCourierAddress' => [

        'street' => trim($_POST['selected']['deliveryAddressInfo']['street']),

        'house' => trim($_POST['selected']['deliveryAddressInfo']['house']),

        'entrance' => trim($_POST['selected']['deliveryAddressInfo']['entrance']),

        'comment' => trim($_POST['selected']['deliveryAddressInfo']['comment']),

    ]];




if ($data['deliveryMethodCode'] == 'courierLenRegion') {

    if (!$data['deliveryCourierAddress']['street']) {

        setError('Укажите Улицу!');

    }



    if (!$data['deliveryCourierAddress']['house']) {

        setError('Укажите Дом!');

    }



    if (!$data['deliveryCourierAddress']['entrance']) {

        setError('Укажите Подъезд!');

    }



    $data['deliveryCourierAddress']['address'] = 'улица: ' . trim($data['deliveryCourierAddress']['street'] . ', дом: ' . $data['deliveryCourierAddress']['house'] . ', подъезд: ' . $data['deliveryCourierAddress']['entrance']);

    $data['deliveryCourierAddress']['address'] = strtr($data['deliveryCourierAddress']['address'], [',,' => ',']);

}



if ($data['deliveryMethodCode'] == 'transportCompany') {

    if (!$data['deliveryPointAddress']) {

        setError('Укажите Адрес пункта самовывоза!');

    }

}



if ($data['deliveryAnyBuyer']) {

    if (!$data['deliveryAnyBuyerName']) {

        setError('Укажите Имя другого получателя!');

    }



    if (!$data['deliveryAnyBuyerPhone']) {

        setError('Укажите Телефон другого получателя!');

    }



    $phoneLength = mb_strlen($data['deliveryAnyBuyerPhone'], 'UTF-8');



    if ($phoneLength > 13 or $phoneLength < 10) {

        setError('Укажите корректный Телефон другого получателя!');

    }

}



if ($personType == 'fiz') {



    $data['lastName'] = trim($_POST['person']['fiz']['lastName']);

    $data['email'] = trim($_POST['person']['fiz']['email']);

    $data['phone'] = getPhone(trim($_POST['person']['fiz']['phone']));

    $data['name'] = trim($_POST['person']['fiz']['name']);

    $data['patronymic'] = trim($_POST['person']['fiz']['patronymic']);



    if (!$data['lastName']) {

        setError('Не указана Фамилия!');

    }



    if (!$data['email']) {

        setError('Не указан E-mail!');

    }



    if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {

        setError('Укажите корректный E-mail!');

    }



    if (!$data['phone']) {

        setError('Не указан Телефон!');

    }



    $phoneLength = mb_strlen($data['phone'], 'UTF-8');



    if ($phoneLength > 13 or $phoneLength < 10) {

        setError('Укажите корректный Телефон!');

    }



    if (!$data['name']) {

        setError('Не указано Имя!');

    }



    if (!$data['patronymic']) {

        setError('Не указано Отчество!');

    }

}



if ($personType == 'legal') {



    $data['companyName'] = trim($_POST['person']['legal']['companyName']);

    $data['inn'] = (int)($_POST['person']['legal']['inn']);

    $data['kpp'] = getPhone(trim($_POST['person']['legal']['kpp']));

    $data['name'] = trim($_POST['person']['legal']['contactPerson']);

    $data['phone'] = trim($_POST['person']['legal']['phone']);

    $data['email'] = trim($_POST['person']['legal']['email']);



    if (!$data['companyName']) {

        setError('Не указана Компания!');

    }



    if (!$data['inn']) {

        setError('Не указан ИНН!');

    }



    $innLength = mb_strlen($data['inn'], 'UTF-8');



    if ($innLength != 10) {

        setError('ИНН должен быть 10 символов!');

    }



    if (!$data['email']) {

        setError('Не указан E-mail!');

    }



    if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {

        setError('Укажите корректный E-mail!');

    }



    if (!$data['phone']) {

        setError('Не указан Телефон!');

    }



    $phoneLength = mb_strlen($data['phone'], 'UTF-8');



    if ($phoneLength > 13 or $phoneLength < 10) {

        setError('Укажите корректный Телефон!');

    }



    if (!$data['name']) {

        setError('Не указано Имя!');

    }

}


$products_in_cart = CSaleBasket::GetList(
    array(),
    [
        'FUSER_ID' => CSaleBasket::GetBasketUserID(),
        'LID' => SITE_ID,
        'ORDER_ID' => NULL
    ],
    false,
    false,
    array('ID', 'NAME', 'PRODUCT_ID', 'PRODUCT_PRICE_ID', 'PRICE', 'CURRENCY', 'QUANTITY', 'DETAIL_PAGE_URL')

);




if (!$data['userId']) {



    $password = md5(time() . SITE_ID);



    $user = new \CUser;



    $arFields = [

        'NAME' => $data['name'],

        'LAST_NAME' => $data['lastName'],

        'SECOND_NAME' => $data['patronymic'],

        'EMAIL' => $data['email'],

        'PERSONAL_PHONE' => $data['phone'],

        'LOGIN' => $data['email'],

        'LID' => SITE_ID,

        'ACTIVE' => 'Y',

        'PASSWORD' => $password,

        'CONFIRM_PASSWORD' => $password,

        'XML_ID' => $password,

        'WORK_COMPANY' => $data['companyName'],

        'UF_INN' => $data['inn'],

        'UF_KPP' => $data['kpp'],

    ];



    $data['userId'] = $user->Add($arFields);



    global $USER;



    if ($data['userId']) {

        $USER->Authorize($data['userId']);

    }



    if ($user->LAST_ERROR) {



        if (strstr($user->LAST_ERROR, 'Пользователь с таким email (')) {

            $filter = ['EMAIL' => $data['email']];

            $userList = CUser::GetList(

                ($by = 'id'),

                ($order = 'asc'),

                $filter

            );

            $userEx = $user = $userList->Fetch();

            if ($userEx['ID']) {

                $USER->Authorize($userEx['ID']);

                $data['userId'] = $userEx['ID'];

            }



        } else {

            setError($user->LAST_ERROR);

        }



    }

} else {



    $user = new \CUser;





    if ($data['name']) {

        $userFields['NAME'] = $data['name'];

    }



    if ($data['lastName']) {

        $userFields['LAST_NAME'] = $data['lastName'];

    }



    if ($data['patronymic']) {

        $userFields['SECOND_NAME'] = $data['patronymic'];

    }



    if ($data['companyName']) {

        $userFields['WORK_COMPANY'] = $data['companyName'];

    }



    if ($data['companyName']) {

        $userFields['WORK_COMPANY'] = $data['companyName'];

    }



    if ($data['inn']) {

        $userFields['UF_INN'] = $data['inn'];

    }



    if ($data['kpp']) {

        $userFields['UF_KPP'] = $data['kpp'];

    }



    global $USER;



    $userData = CUser::GetByID($data['userId'])->Fetch();



    if (!$userFields['NAME']) {

        $userFields['NAME'] = $userData['NAME'];

    }



    if (!$userFields['LAST_NAME']) {

        $userFields['LAST_NAME'] = $userData['LAST_NAME'];

    }



    if (!$userFields['SECOND_NAME']) {

        $userFields['SECOND_NAME'] = $userData['SECOND_NAME'];

    }





    $user->Update($data['userId'], $userFields);

}


Loader::includeModule('aspro.max');


Loader::includeModule('sale');

$arItems = CMax::getBasketItems($iblockID, "ID");

foreach ($arItems as $key => $arItem)
{ 
    foreach ($arItem as $id){
        CSaleBasket::Delete($id);
    }
}





foreach ($products_in_cart->arResult as $product) {

    $products[] = [

        'PRODUCT_ID' => $product['PRODUCT_ID'],

        'PRODUCT_PROVIDER_CLASS' => '\Bitrix\Catalog\Product\CatalogProvider',

        'NAME' => $product['NAME'],

        'PRICE' => $product['PRICE'],

        'CURRENCY' => 'RUB',

        'QUANTITY' => $product['QUANTITY'],

    ];

}





$basket = Bitrix\Sale\Basket::create(SITE_ID);




foreach ($products as $product) {

    $item = $basket->createItem("catalog", $product["PRODUCT_ID"]);

    unset($product["PRODUCT_ID"]);

    $item->setFields($product);

}



$order = \Bitrix\Sale\Order::create(SITE_ID, $data['userId']);



if ($personType == 'fiz') {

    $order->setPersonTypeId(7);

}



if ($personType == 'legal') {

    $order->setPersonTypeId(8);

}



$order->setBasket($basket);





$propertyCollection = $order->getPropertyCollection();

foreach ($propertyCollection as $property) {



    /* Профиль */

    if ($property->getField('CODE') == 'INN') $property->setValue($data['inn']);

    if ($property->getField('CODE') == 'KPP') $property->setValue($data['kpp']);

    if ($property->getField('CODE') == 'COMPANY') $property->setValue($data['companyName']);

    if ($property->getField('CODE') == 'EMAIL') $property->setValue($data['email']);

    if ($property->getField('CODE') == 'PHONE') $property->setValue($data['phone']);

    if ($property->getField('CODE') == 'CONTACT_PERSON') $property->setValue($data['name']);



    /* Доставка */

    if ($property->getField('CODE') == 'DELIVERY_TIME') $property->setValue($data['deliveryTime']);



    /* Другой транспортная компания */

    if ($data['deliveryMethodCode'] == 'transportCompany') {

        if ($property->getField('CODE') == 'TRANSPORT_COMPANY') $property->setValue($data['deliveryTransportCompany']);

        if ($property->getField('CODE') == 'ADDRESS_PICKUP_POINT') $property->setValue($data['deliveryPointAddress']);

    }



    /* Другой получатель */

    if ($data['deliveryAnyBuyer']) {

        if ($property->getField('CODE') == 'ORDER_ANY_BUYER') $property->setValue('Y');

        if ($property->getField('CODE') == 'NAME_ANY_BUYER') $property->setValue($data['deliveryAnyBuyerName']);

        if ($property->getField('CODE') == 'PHONE_ANY_BUYER') $property->setValue($data['deliveryAnyBuyerPhone']);

    }



    /* Курьер */

    if ($data['deliveryMethodCode'] == 'courierLenRegion') {

        if ($property->getField('CODE') == 'ADDRESS') $property->setValue($data['deliveryCourierAddress']['address']);

        if ($property->getField('CODE') == 'COMMENT') $property->setValue($data['deliveryCourierAddress']['comment']);

    }



    if ($property->getField('CODE') == 'LOCATION') $property->setValue('');

    if ($property->getField('CODE') == 'ZIP') $property->setValue('');

    if ($property->getField('CODE') == 'CITY') $property->setValue('');


    /* Оплата */

    $paymentCode = md5(time().'H%8LJ^&!Mj(12*&!Qa;ksQ');

    if ($property->getField('CODE') == 'PAYMENT_LINK') $property->setValue('elar.group/pay/'.$paymentCode);


}





$shipmentCollection = $order->getShipmentCollection();



$shipment = $shipmentCollection->createItem(

    Bitrix\Sale\Delivery\Services\Manager::getObjectById($data['deliveryMethodId'])

);



$shipmentItemCollection = $shipment->getShipmentItemCollection();



foreach ($basket as $basketItem) {

    $item = $shipmentItemCollection->createItem($basketItem);

    $item->setQuantity($basketItem->getQuantity());

}



$paymentCollection = $order->getPaymentCollection();



$payment = $paymentCollection->createItem(

    Bitrix\Sale\PaySystem\Manager::getObjectById($data['paymentMethodId'])

);



$payment->setField("SUM", $order->getPrice());



$payment->setField("CURRENCY", $order->getCurrency());



if($data['deliveryMethodCode'] == 'courierLenRegion'){
    $shipment->setBasePriceDelivery($data['deliveryPrice']);
}



if($data['paymentMethodId'] == 1){
    $order->setField('STATUS_ID', 'CD');
} else {
    $order->setField('STATUS_ID', 'N');
}





ob_start();

$r = $order->save();

$orderId = $r->getId();

ob_end_clean();



if ($userEx) {

    $USER->Logout();

}



$url = '/order/?userId=' . $userEx['ID'] . '&tkn=' . md5($userEx['ID'] . '89302778200') . '&ORDER_ID=' . $orderId . '-' . date('d') . '/' . date('m') . '/' . date('Y');



setSuccess(['url' => $url]);



function getPhone($phone)

{

    $phone = trim($phone);



    return strtr($phone, ['+' => '', '(' => '', ')' => '', ' ' => '', '-' => '']);

}





function setError($error)

{

    header('Content-Type: application/json; charset=utf-8');



    echo json_encode([

        'status' => 'error',

        'errorMessage' => $error

    ]);

    exit();

}



function setSuccess($data)

{

    header('Content-Type: application/json; charset=utf-8');



    echo json_encode([

        'status' => 'ok',

        'data' => $data

    ]);

    exit();

}