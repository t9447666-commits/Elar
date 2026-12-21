<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>

<section id="reviews" class="reviews text-center section">
        <div class="container">
          <div class="row">
            <div class="text-center col-md-6 col-md-offset-3">
              <h2 class="section-title"><?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/req-name.php"), false);?></h2>
              <p><?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/req-text.php"), false);?></p>
            </div>
          </div>
          <div class="section-body">
            <div class="row">
              <div class="review-carousel carousel">
              <?foreach($arResult["ITEMS"] as $arItem):
                    $this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
           	        $this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));                            
              ?>
                <div class="review" id="<?=$this->GetEditAreaId($arItem['ID']);?>">
                  <div class="text-center">
                    <img alt="<?=$arItem['NAME'];?>" title="<?=$arItem['NAME'];?>" class="img-circle" src="<?=$arItem['PREVIEW_PICTURE']['SRC'];?>" />
                    <h3><?=$arItem['NAME'];?></h3>
                    <i class="fa fa-2x fa-quote-right"></i>
                    <p><?=$arItem['PREVIEW_TEXT'];?></p>
                  </div>
                </div>
              <? endforeach;?>
              </div>
            </div>
          </div>
        </div>
      </section>