<footer class="footer">
        <div class="second__container">
             <div class="footer__container">
                 <div class="footer__block">
                     <a href="https://elar.group/">
                         <img src="<?=SITE_TEMPLATE_PATH?>/images/image 69.svg" alt="" class="footer__logo">
                     </a>
                     <div class="footer__logo__info">© 2022-2023, ELAR - официальный магазин метизов и крепежной продукции</div>
                 </div>
                 <nav class="footer__block">
                     <ul>
                         <li><a class="nav__link__footer" href="https://elar.group/">Главная</a></li>
                         <li><a class="nav__link__footer" href="https://elar.group/catalog/">Каталог</a></li>
                         <li><a class="nav__link__footer" href="https://elar.group/contacts/payanddelivery.php">Доставка и оплата</a></li>
                         <li><a class="nav__link__footer" href="https://elar.group/contacts/KONTAKT_ELAR.php">Контакты</a></li>
                         <li><a class="nav__link__footer" href="https://elar.group/contacts/about%20us.php">О компании</a></li>
                     </ul>
                 </nav>
                 <div class="footer__block">
					 <a href="mailto:sale@elar.group" class="footer__block__link">sale@elar.group</a>
					 <a href="tel:+78124678620" class="footer__block__link">+7 (812) 467-86-20</a>
                     <div class="footer__block__link">Низинское сельское поселение, деревня Владимировка, ул. Березовая, стр.12</div>
                 </div>
             </div>
        </div>
     </footer> 
<style>
/*FOOTER*/
.footer{
    background: rgb(249, 249, 249);
    height: 254px;
    padding-top: 73px;
    margin-top: 64px;
}

.footer__container{
    display: flex;
    justify-content: space-between;
}

.footer__logo__info{
    max-width: 273px;
    color: rgb(0, 0, 0);
    font-family: "Open Sans";
    font-size: 14px;
    font-weight: 600;
    line-height: 120%;
    margin-top: 24px;
    letter-spacing: 2%;
    text-align: left;
}

.footer__block ul{
    display: flex;
    flex-direction: column;
    grid-gap: 12px;
	margin: 0;
}
.footer__block ul li{
	margin: 0;
}

	.footer__block ul li:before{
		content:"";
}

	.footer .second__container{
		padding: 0 20px;
}
.nav__link__footer{
    color: rgb(80, 80, 80);
    font-family: "Open Sans";
    font-size: 16px;
    font-weight: 600;
    line-height: 22px;
    letter-spacing: 2%;
    text-align: left;
    text-decoration: none;
}

.footer__block__link{
    color: rgb(0, 0, 0);
    font-family: "Open Sans";
    margin-bottom: 20px;
    font-size: 16px;
    font-weight: 600;
    max-width: 477px;
    line-height: 120%;
    letter-spacing: 2%;
    text-align: left;
	display: block;
}
.footer__block__link a{
	color: rgb(0, 0, 0);
}

@media(max-width: 1024px){
	.footer__block__link{
			max-width: 387px;
	}
}
@media(max-width: 900px){
	.footer__block__link{
			max-width: 247px;
	}
}

@media(max-width: 734px){
		.footer {
			height: auto;
			padding-top: 32px;
			padding-bottom: 42px;
		}
		.footer__container{
			flex-direction: column;
		}
		.footer__logo__info{
			margin-left :auto;
			margin-right:auto;
			max-wdith: 250px;
			text-align: center;
			margin-bottom: 48px;
		}
		.footer__block__link,.footer__block__link{
			margin-left :auto;
			margin-right:auto;
			text-align: center;
		}
		nav.footer__block{
			margin-bottom: 48px;
		}
		.footer__block__link {
        max-width: 540px;
    }
}
/*FOOTER*/


</style>