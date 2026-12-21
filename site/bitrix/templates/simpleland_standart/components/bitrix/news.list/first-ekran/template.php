<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>
<?foreach($arResult["ITEMS"] as $arItem):
            	$this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
            	$this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));
            	?>
    <main id="home" class="masthead masked" style="background: url(<?=$arItem["PREVIEW_PICTURE"]["SRC"]?>) 50% 0 no-repeat;">
      <div class="opener rel-1" id="<?=$this->GetEditAreaId($arItem['ID']);?>">
        <div class="container">
          <div class="row">
            <div class="lead col-lg-6">
              <h1 class="wow fadeInDown"><?=$arItem['NAME'];?></h1>
              <p class="lead-text"><?=$arItem['PREVIEW_TEXT'];?></p>
              <div class="lead-controls">
                <a href="#orderform" class="btn-lead btn"><?=$arItem['PROPERTIES']['BUTTON_TEXT']['VALUE'];?></a>
                <? if ($arItem['PROPERTIES']['VIDEO_LINK']['VALUE']) { ?>                
                    <a href="http://www.youtube.com/watch?v=<?=$arItem['PROPERTIES']['VIDEO_LINK']['VALUE'];?>" class="text-white play play-home js-play">
                        <i class="fa fa-play-circle"></i>
                        <?=$arItem['PROPERTIES']['VIDEO_TEXT']['VALUE'];?>
                    </a>
                <? } ?>                
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
<? endforeach;?>