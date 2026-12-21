<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>

      <section class="product bgc-light text-center section-sm">
        <div class="container">
        <?foreach($arResult["ITEMS"] as $arItem): 
            	$this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
            	$this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));        
        ?>
          <div class="row" >
              <div class="text-center wow animatePhone" data-wow-duration="2s" id="<?=$this->GetEditAreaId($arItem['ID']);?>"><img alt="<?=$arItem["PREVIEW_PICTURE"]["ALT"]?>" class="img-responsive" src="<?=$arItem["PREVIEW_PICTURE"]["SRC"]?>" /></div>
          </div>
          <? endforeach; ?>
        </div>
      </section>