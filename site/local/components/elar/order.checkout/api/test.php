<?

require $_SERVER['DOCUMENT_ROOT'] . '/bitrix/modules/main/include/prolog_before.php';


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

echo '<pre>';
print_r($products_in_cart);
exit();