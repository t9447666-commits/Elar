<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>

      <section id="partners" class="partners bgc-light">
        <div class="container">
          <div class="row">
            <div class="partners-carousel">
            <?foreach($arResult["ITEMS"] as $arItem):
            	$this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
            	$this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));
            	?>
              <div class="partner" id="<?=$this->GetEditAreaId($arItem['ID']);?>">
                <img alt="<?=$arItem["PREVIEW_PICTURE"]["ALT"]?>" title="<?=$arItem["PREVIEW_PICTURE"]["TITLE"]?>" class="img-responsive" src="<?=$arItem["PREVIEW_PICTURE"]["SRC"]?>" />
              </div>
            <? endforeach; ?>
            </div>
          </div>
        </div>
      </section>