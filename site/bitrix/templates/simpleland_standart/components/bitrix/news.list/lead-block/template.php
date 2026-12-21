<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>


<section id="banner" class="text-white bgc-primary section-sm">
        <div class="container">
        <?foreach($arResult["ITEMS"] as $arItem): 
            $this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
           	$this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));
        ?>
          <div class="row" id="<?=$this->GetEditAreaId($arItem['ID']);?>">
            <div class="col-md-4">
              <h2 class="banner-title text-white"><?=$arItem['NAME'];?></h2>
            </div>
            <div class="col-md-5">
              <span class="text-opacity"><?=$arItem['PREVIEW_TEXT'];?></span>
            </div>
            <div class="col-md-3 top-space-sm"><a href="#orderform" class="btn btn-b-white"><?=$arItem['CODE'];?></a></div>
          </div>
        <? endforeach;?>
        </div>
      </section>