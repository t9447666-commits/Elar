<?

define("STOP_STATISTICS", TRUE);
define("NO_KEEP_STATISTIC", TRUE);
define("NO_AGENT_STATISTIC", TRUE);

require($_SERVER["DOCUMENT_ROOT"] . '/bitrix/modules/main/include/prolog_before.php');

use Bitrix\Main\Loader;

//$GLOBALS['arrFilter']['PROPERTY_EVENT_MONTH'] = $_GET['month'];

$filter = [
    'IBLOCK_ID' => 128,
];

if(!empty($_POST['search'])) {
    $filter['%NAME'] = $_POST['search'];
}

$rList = CIBlockElement::GetList(["SORT" => "ASC"], $filter, FALSE, [
    'nPageSize' => 20,
], [
    '*',
]);

$getProps = [];

$list = [];
while($item = $rList->Fetch()) {
    $list[] = $item;
}
$rList = $list;

$filter['ID'] = array_column($rList, 'ID');

\CIBlockElement::GetPropertyValuesArray($getProps, $filter['IBLOCK_ID'], $filter, [
    'ID',
    'NAME',
    'DETAIL_PICTURE',
    'PREVIEW_PICTURE',
]);

$list = [];
$i = 0;
foreach($rList as $item) {

    $item = array_merge($item, array_column($getProps[$item['ID']], 'VALUE', 'CODE'));

    $image = FALSE;
    if($item['DETAIL_PICTURE']) {
        $image = $item['DETAIL_PICTURE'];
    }
    else if($item['PREVIEW_PICTURE']) {
        $image = $item['PREVIEW_PICTURE'];
    }

    $rDataImage = [];
    if(!empty($image)) {
        $rDataImage = (array)CFile::GetByID($image);
        if(!empty($rDataImage['arResult'])) {
            $rDataImage = $rDataImage['arResult'][0];
        }
    }

    $price = 0;
    if(!empty($item['MINIMUM_PRICE'])) {
        $price = $item['MINIMUM_PRICE'];
    }
    else if(!empty($item['MAXIMUM_PRICE'])) {
        $price = $item['MAXIMUM_PRICE'];
    }

    if(empty($price) || empty($rDataImage['SRC'])) continue;

    $sale = '';

    if((empty($item['MINIMUM_PRICE']) || empty($item['MAXIMUM_PRICE'])) || $item['MINIMUM_PRICE'] == $item['MAXIMUM_PRICE']) {
        $priceFull = '<div class="price__container">
            <div class="price__container__new">' . $price . ' ₽</div>
        </div>';
    }
    else {
//        $res = 100 - round(100 / $item['MINIMUM_PRICE'] * $item['MAXIMUM_PRICE']);
//        $sale = '<div class="sale">-' . $res . '%</div>';
        $priceFull = '<div class="price__container">
            <div class="price__container__new">' . $item['MINIMUM_PRICE'] . ' ₽</div>
            <div class="price__container__old">' . $item['MAXIMUM_PRICE'] . ' ₽</div>
        </div>';
    }

    $priceFull = '';

    $i++;
    if($i > 6) break;

    $img = '';
    if(!empty($rDataImage['SRC'])) {
        $img = '<img src="' . $rDataImage['SRC'] . '"">';
    }

    $weight = 0;
    if(!empty($item['PROP_159'])) {
        $weight = $item['PROP_159'];
    }

    $article = 0;
    if(!empty($item['CML2_ARTICLE'])) {
        $article = $item['CML2_ARTICLE'];
    }

    //    echo '<pre>';
    //    print_r($item);
    //    die;

    $list[] = '<li class="cart__fast__add__product--item" data-item="' . $item['ID'] . '" data-stock="' . $item['ID'] . '">
            <div class="cart__fast__add__product--item__image">' . $img . '</div>
            <div class="cart__fast__add__product--item__info">
            
                ' . $sale . '
            
                <div class="cart__fast__add__product--item__head">
                    <span class="cart__fast__add__product--item__code">Артикул: ' . $article . '</span>
                </div>
            
                <div class="cart__fast__add__product--item__content">
                    <span class="cart__fast__add__product--item__name">' . $item['NAME'] . '</span>
                </div>
            
                <div class="cart__fast__add__product--item__footer">
                    <span class="cart__fast__add__product--item__weight">' . $weight . ' кг</span>
                    <span class="cart__fast__add__product--item__price">' . $price . ' ₽ за шт</span>
                </div>
                
                <div class="cart__fast__add__product--item__btns">
                        
                    ' . $priceFull . '
                        
                    <div class="cart__fast__add__product--item__counter js_cart__fast__add__product--item__counter">
                        <button class="order__click order__click__counter">-</button>
                        <input type="text" value="1">
                        <button class="order__click order__click__counter">+</button>
                    </div>
                
                    <button class="order__click to-cart cart__fast__add__product--item__button active
                        js__cart__fast__add__product--item__button" 
                        data-item="' . $item['ID'] . '"
                        data-quantity="1"
                        data-add_item="Y"
                        data-offers="N"
                        data-iblockID="128"
                        data-part_props="N"
                        data-add_props="Y"
                        >Добавить</button>
                    
                </div>
            </div>
    </li>';
}

echo $list = '<ul class="cart__fast__add__product--list">' . implode($list) . '</ul>';