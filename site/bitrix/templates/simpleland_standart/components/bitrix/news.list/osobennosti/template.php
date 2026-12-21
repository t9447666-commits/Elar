<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>

    <section id="about" class="about text-center section">
        <div class="container">
           <div class="row">
            <div class="col-md-6 col-md-offset-3">
              <h2 class="section-title"><?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/about.php"), false);?></h2>
              <p><?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/about-lead.php"), false);?></p>
            </div>
          </div>
          <div class="section-body">
            <div class="row row-columns row-padding">
            <?foreach($arResult["ITEMS"] as $arItem):
                $this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
            	$this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));
            ?>
              <div class="column column-padding col-md-4" id="<?=$this->GetEditAreaId($arItem['ID']);?>">
                <i class="icon fa fa-5x <?=$arItem['CODE'];?>"></i>
                <h3><?=$arItem['NAME'];?></h3>
                <p><?=$arItem['PREVIEW_TEXT'];?></p>
              </div>
            <? endforeach;?>
            </div>
          </div>
        </div>
      </section>