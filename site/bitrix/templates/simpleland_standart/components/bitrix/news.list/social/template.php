<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>
        <div class="social">
        <?foreach($arResult["ITEMS"] as $arItem):?>
          <a href="<?=$arItem['NAME'];?>" class="fa fa-2x <?=$arItem['CODE'];?>" target="_blank" rel="nofollow"></a>
        <? endforeach; ?>
        </div>