<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>

<section id="contacts" class="contacts text-center section">
        <div class="container">
          <div class="row">
            <div class="col-md-6 col-md-offset-3">
              <h2 class="section-title"><?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/contacts-name.php"), false);?></h2>
              <p><?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/contacts-text.php"), false);?></p>
            </div>
          </div>
          <div class="section-body">
            <div class="row row-columns row-padding">
            <? foreach ($arResult['ITEMS'] as $arItem): 
                    $this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
           	        $this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));                          
            ?>
              <div class="col-contact column column-padding col-md-4" id="<?=$this->GetEditAreaId($arItem['ID']);?>">
                <i class="icon fa fa-3x <?=$arItem['CODE'];?>"></i>
                <h3><?=$arItem['NAME'];?></h3>
                <p>
                <? foreach ($arItem['PROPERTIES']['DATA']['VALUE'] as $val) { ?>
                    <?=$val;?>,<br />
                <? } ?>
                </p>
              </div>
            <? endforeach;?>
            </div>
          </div>
        </div>
        <div class="section-body map-layer">
          <?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/map.php"), false);?>
        </div>
      </section>