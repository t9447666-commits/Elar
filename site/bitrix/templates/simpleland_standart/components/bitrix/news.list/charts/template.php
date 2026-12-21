<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>

<section id="charts" class="charts section">
        <div class="container">
          <div class="row-columns row-padding row">
            <div class="column col-md-6 col-md-push-6">
              <h2 class="section-title"><?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/available.php"), false);?></h2>
              <p><?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/avail-text.php"), false);?></p>
            </div>
            <div class="column col-md-6 col-md-pull-6 text-center">
              <div class="row-columns row">
              <?foreach($arResult["ITEMS"] as $arItem): 
                    $this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
           	        $this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));

              ?>
                <div class="column col-pie" id="<?=$this->GetEditAreaId($arItem['ID']);?>">
                  <div class="chart" data-percent="<?=$arItem["PROPERTIES"]['PERSENT']['VALUE'];?>">
                    <div class="chart-content">
                      <div class="chart-title"><?=$arItem["PROPERTIES"]['TEXT_TOP']['VALUE'];?></div>
                      <div class="chart-number"><?=$arItem["PROPERTIES"]['NUMB']['VALUE'];?></div>
                      <div class="line line-center"></div>
                      <div class="chart-type"><?=$arItem["PROPERTIES"]['TEXT_BOTTOM']['VALUE'];?></div>
                    </div>
                  </div>
                </div>
              <? endforeach;?>
              </div>
            </div>
          </div>
        </div>
      </section>