<?php if (!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED !== true) die();

/** @var array $arParams */

/** @var array $arResult */



$this->addExternalJS('/local/components/elar/order.checkout/templates/.default/vue/vue.js');



$deliveryMethods = json_encode($arResult['deliveryMethods']);

$paymentMethods = json_encode($arResult['paymentMethods']);

$deliveryTransportMethods = json_encode($arResult['deliveryTransportMethods']);

$deliveryTransportTimes = json_encode($arResult['deliveryTransportTimes']);

$minSum = json_encode($arResult['minSum']);

$user = $arResult['user'];



?>



<div class="OrderCheckout">



    <div id="OrderCheckout__person"

         :class="{'OrderCheckout__person' : true, 'OrderCheckout__person--active-fiz' : personType === 'fiz', 'OrderCheckout__person--active-legal' : personType === 'legal'}">





        <div class="OrderCheckout__buttons">



            <div @click="setPersonType('fiz')" class="OrderCheckout__button OrderCheckout__button_fiz">

                <div class="OrderCheckout__button-check"></div>

                <div class="OrderCheckout__button-title">Физическое лицо</div>

            </div>

            <div @click="setPersonType('legal')" class="OrderCheckout__button OrderCheckout__button_legal">

                <div class="OrderCheckout__button-check"></div>

                <div class="OrderCheckout__button-title">Юридическое лицо</div>

            </div>



        </div>



        <div class="OrderCheckout__content">





            <div v-if="personType === 'fiz'" class="OrderCheckout__content-inputs OrderCheckout__content-inputs_fiz">



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.fiz.lastName" class="OrderCheckout__input-title">Фамилия<span>*</span></div>

                    <input v-model="person.fiz.lastName" class="OrderCheckout__input" autocomplete="off" maxlength="24">

                </div>



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.fiz.name" class="OrderCheckout__input-title">Имя<span>*</span></div>

                    <input v-model="person.fiz.name" class="OrderCheckout__input" autocomplete="off" maxlength="24">

                </div>



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.fiz.patronymic" class="OrderCheckout__input-title">Отчество<span>*</span></div>

                    <input v-model="person.fiz.patronymic" class="OrderCheckout__input" maxlength="64"

                           autocomplete="off">

                </div>



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.fiz.email" class="OrderCheckout__input-title">E-mail<span>*</span></div>

                    <input v-model="person.fiz.email" class="OrderCheckout__input" autocomplete="off" maxlength="64">

                </div>



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.fiz.phone" class="OrderCheckout__input-title">Телефон<span>*</span></div>

                    <input v-model="person.fiz.phone" class="OrderCheckout__input phone" autocomplete="off"

                           maxlength="13">

                </div>





            </div>



            <div v-if="personType === 'legal'"

                 class="OrderCheckout__content-inputs OrderCheckout__content-inputs_legal">



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.legal.companyName" class="OrderCheckout__input-title">Название

                        организации<span>*</span></div>

                    <input v-model="person.legal.companyName" class="OrderCheckout__input" autocomplete="off"

                           maxlength="32">

                </div>



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.legal.inn" class="OrderCheckout__input-title">ИНН<span>*</span></div>

                    <input v-model="person.legal.inn" class="OrderCheckout__input" autocomplete="off"

                           min="10"

                           maxlength="10">

                </div>



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.legal.kpp" class="OrderCheckout__input-title">КПП</div>

                    <input v-model="person.legal.kpp" class="OrderCheckout__input" autocomplete="off"

                           maxlength="13">

                </div>



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.legal.contactPerson" class="OrderCheckout__input-title">Контактное

                        лицо<span>*</span></div>

                    <input v-model="person.legal.contactPerson" class="OrderCheckout__input" autocomplete="off"

                           maxlength="32">

                </div>



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.legal.phone" class="OrderCheckout__input-title">Телефон<span>*</span></div>

                    <input v-model="person.legal.phone" class="OrderCheckout__input phone" autocomplete="off"

                           maxlength="13">

                </div>



                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!person.legal.email" class="OrderCheckout__input-title">E-mail<span>*</span></div>

                    <input v-model="person.legal.email" class="OrderCheckout__input" autocomplete="off"

                           maxlength="64">

                </div>



                <div v-if="minSum.legal.value > order.sum && order.sum" class="OrderCheckout__content-min-sum-error">

                    <svg class="OrderCheckout__content-min-sum-error-icon" width="50" height="50" viewBox="0 0 50 50"

                         fill="none" xmlns="http://www.w3.org/2000/svg">

                        <path fill-rule="evenodd" clip-rule="evenodd"

                              d="M25 50C38.8071 50 50 38.8071 50 25C50 11.1929 38.8071 0 25 0C11.1929 0 0 11.1929 0 25C0 38.8071 11.1929 50 25 50ZM25 47.6843C12.4718 47.6843 2.31567 37.5282 2.31567 25C2.31567 12.4718 12.4718 2.31567 25 2.31567C37.5282 2.31567 47.6843 12.4718 47.6843 25C47.6843 37.5282 37.5282 47.6843 25 47.6843ZM26.2203 12.5072C25.5216 12.1811 24.7231 12.1412 23.9954 12.3959L23.8664 12.441C22.8349 12.8021 22.0501 13.6518 21.7719 14.7086L21.6803 15.0569C21.5311 15.624 21.5094 16.2171 21.6169 16.7936L23.3198 25.9273C23.4253 26.4934 23.7745 26.9845 24.2745 27.2703C24.8576 27.6035 25.5781 27.6135 26.1747 27.2954C26.7378 26.995 27.124 26.4406 27.2092 25.8123L28.3505 17.3949C28.4712 16.5052 28.351 15.5993 28.0026 14.7718L27.6934 14.0376C27.4091 13.3624 26.8841 12.817 26.2203 12.5072ZM23.2088 10.1486C24.5232 9.68859 25.9653 9.76072 27.2271 10.3496C28.4261 10.9091 29.3744 11.8942 29.8878 13.1136L30.197 13.8479C30.7106 15.0678 30.8877 16.4032 30.7099 17.7148L29.5686 26.1322C29.38 27.5229 28.5298 28.7377 27.2951 29.3962C25.9805 30.0973 24.3907 30.0789 23.0932 29.3375C21.986 28.7048 21.2129 27.6173 20.9792 26.3637L19.2763 17.23C19.1043 16.3075 19.1389 15.3584 19.3777 14.4509L19.4694 14.1027C19.9488 12.2809 21.3017 10.8161 23.0798 10.1938L23.2088 10.1486ZM29.1631 35.5151C29.1631 37.7067 27.3864 39.4834 25.1948 39.4834C23.0032 39.4834 21.2266 37.7067 21.2266 35.5151C21.2266 33.3235 23.0032 31.5469 25.1948 31.5469C27.3864 31.5469 29.1631 33.3235 29.1631 35.5151ZM23.3461 35.5151C23.3461 36.5362 24.1738 37.3639 25.1948 37.3639C26.2158 37.3639 27.0435 36.5362 27.0435 35.5151C27.0435 34.4941 26.2158 33.6664 25.1948 33.6664C24.1738 33.6664 23.3461 34.4941 23.3461 35.5151Z"

                              fill="#EB0038"/>

                    </svg>

                    <div class="OrderCheckout__content-min-sum-error-text" v-html="minSum.legal.text">

                    </div>

                </div>



            </div>





            <div v-if="personType === 'fiz'">

                <div v-if="person.fiz.lastName.length > 0 && person.fiz.lastName.length <= 1" class="OrderCheckout__error">
                    Укажите корректную Фамилию!
                </div>
                <div v-if="person.fiz.name.length > 0 && person.fiz.name.length <= 1" class="OrderCheckout__error">
                    Укажите корректное Имя!
                </div>
                <div v-if="person.fiz.patronymic.length > 0 && person.fiz.patronymic.length <= 3" class="OrderCheckout__error">
                    Укажите корректное Отчество!
                </div>
                <div v-if="person.fiz.email.length > 0 && !isValidEmail(person.fiz.email)" class="OrderCheckout__error">
                    Укажите корректный E-mail!
                </div>
                <div v-if="person.fiz.phone.length > 0 && person.fiz.phone.length <= 9" class="OrderCheckout__error">
                    Укажите корректный телефон!
                </div>


                <div v-if="person.fiz.lastName.length > 2 && person.fiz.name.length  > 2 && isValidEmail(person.fiz.email) && person.fiz.patronymic.length > 3 && person.fiz.email.length > 4 && person.fiz.phone.length > 10"

                     class="checkoutBoxButton js_scrollTo" data-id="deliveryPoint"

                     @click="showBox.deliveryMethods = true">Дальше

                </div>

                <div v-else class="checkoutBoxButton checkoutBoxButton__disabled">Дальше</div>

            </div>



            <div v-if="personType === 'legal'">

                <div v-if="person.legal.companyName.length > 0 && person.legal.companyName.length <= 3" class="OrderCheckout__error">
                    Укажите корректное название Компании!
                </div>
                <div v-if="person.legal.inn.length > 0 && person.legal.inn.length != 10" class="OrderCheckout__error">
                    Укажите корректный ИНН!
                </div>
                <div v-if="person.legal.contactPerson.length > 0 && person.legal.contactPerson.length <= 3" class="OrderCheckout__error">
                    Укажите корректное Контактное лицо!
                </div>
                <div v-if="person.legal.email.length > 0 && !isValidEmail(person.legal.email)" class="OrderCheckout__error">
                    Укажите корректный E-mail!
                </div>
                <div v-if="person.legal.phone.length > 0 && person.legal.phone.length <= 9" class="OrderCheckout__error">
                    Укажите корректный телефон!
                </div>

                <div v-if="person.legal.companyName.length > 3 && person.legal.inn.length === 10 && isValidEmail(person.legal.email) && person.legal.contactPerson.length > 3 && person.legal.phone.length > 10 && order.sum >= minSum.legal.value"

                     class="checkoutBoxButton js_scrollTo" data-id="deliveryPoint"

                     @click="showBox.deliveryMethods = true">Дальше

                </div>

                <div v-else class="checkoutBoxButton checkoutBoxButton__disabled">Дальше</div>

            </div>



        </div>



    </div>



    <div id="deliveryPoint" v-if="delivery.methods && showBox.deliveryMethods" class="checkoutBox">



        <div class="cart__title checkoutBox__title checkoutBox__title_border">Способ доставки</div>



        <div class="OrderCheckout__deliveryMethods">



            <div class="OrderCheckout__deliveryMethods-items">



                <div v-for="method in delivery.methods">



                    <div v-if="method.code === 'transportCompany' && personType === 'fiz' && minSum.fiz.transportCompanyValue > order.sum">



                        <div class="OrderCheckout__deliveryMethods-item-transportCompany-error">



                            <svg class="OrderCheckout__deliveryMethods-item-transportCompany-error-icon" width="36"

                                 height="37" viewBox="0 0 36 37" fill="none" xmlns="http://www.w3.org/2000/svg">

                                <path fill-rule="evenodd" clip-rule="evenodd"

                                      d="M18 36.5C27.9411 36.5 36 28.4411 36 18.5C36 8.55887 27.9411 0.5 18 0.5C8.05887 0.5 0 8.55887 0 18.5C0 28.4411 8.05887 36.5 18 36.5ZM18 34.8327C8.97969 34.8327 1.66728 27.5203 1.66728 18.5C1.66728 9.47969 8.97969 2.16728 18 2.16728C27.0203 2.16728 34.3327 9.47969 34.3327 18.5C34.3327 27.5203 27.0203 34.8327 18 34.8327ZM18.928 9.40791C18.3996 9.16133 17.7957 9.13113 17.2454 9.32375L17.1525 9.35626C16.3762 9.62795 15.7856 10.2674 15.5762 11.0628L15.5103 11.3135C15.3988 11.7371 15.3826 12.1802 15.4629 12.6108L16.689 19.1871C16.7707 19.6257 17.0412 20.0061 17.4285 20.2274C17.8805 20.4857 18.4384 20.4934 18.9002 20.247C19.3359 20.0147 19.6349 19.5858 19.7009 19.0991L20.5226 13.0386C20.6121 12.379 20.523 11.7075 20.2647 11.094L20.0421 10.5653C19.8271 10.0547 19.43 9.6422 18.928 9.40791ZM16.7498 7.90796C17.6697 7.58599 18.6791 7.63648 19.5623 8.04864C20.4015 8.44025 21.0652 9.12975 21.4245 9.98323L21.6471 10.5119C22.0095 11.3726 22.1345 12.3147 22.009 13.2401L21.1873 19.3006C21.0561 20.2676 20.4649 21.1126 19.6061 21.5706C18.6919 22.0582 17.5864 22.0453 16.6843 21.5298C15.9144 21.0899 15.3769 20.3337 15.2144 19.462L13.9883 12.8858C13.8674 12.2372 13.8917 11.5698 14.0597 10.9318L14.1256 10.6811C14.4618 9.40376 15.4103 8.3768 16.6569 7.94047L16.7498 7.90796ZM21.0015 26.0707C21.0015 27.6487 19.7223 28.9279 18.1443 28.9279C16.5664 28.9279 15.2872 27.6487 15.2872 26.0707C15.2872 24.4928 16.5664 23.2136 18.1443 23.2136C19.7223 23.2136 21.0015 24.4928 21.0015 26.0707ZM16.8132 26.0707C16.8132 26.8059 17.4092 27.4018 18.1443 27.4018C18.8795 27.4018 19.4754 26.8059 19.4754 26.0707C19.4754 25.3356 18.8795 24.7397 18.1443 24.7397C17.4092 24.7397 16.8132 25.3356 16.8132 26.0707Z"

                                      fill="#EB0038"/>

                            </svg>



                            <div class="OrderCheckout__deliveryMethods-item-transportCompany-error-icon-content">



                                <div class="OrderCheckout__deliveryMethods-item-content-title"

                                     v-if="method.title"

                                     v-html="method.title">

                                </div>

                                <div class="OrderCheckout__deliveryMethods-item-content-text"

                                     v-if="method.text"

                                     v-html="method.text">

                                </div>

                                <div class="OrderCheckout__deliveryMethods-item-content-text-terms">



                                    <div class="OrderCheckout__deliveryMethods-item-content-text-terms-content-item">

                                        <div class="OrderCheckout__deliveryMethods-item-content-text-terms-content-item-text">

                                            Доставка возможна при заказе от <span

                                                    v-html="minSum.fiz.transportCompanyValue"></span>р.

                                        </div>

                                        <div class="OrderCheckout__deliveryMethods-item-content-text-terms-content-item-text">

                                            Добавьте товар до суммы <span

                                                    v-html="minSum.fiz.transportCompanyValue"></span>р.

                                        </div>

                                    </div>



                                    <svg data-id="basket-root"

                                         class="js_scrollTo OrderCheckout__deliveryMethods-item-content-text-terms-icon"

                                         width="33" height="33" viewBox="0 0 33 33" fill="none"

                                         xmlns="http://www.w3.org/2000/svg">

                                        <rect x="0.5" y="0.5" width="32" height="32" rx="16" stroke="#FE6F00"/>

                                        <path d="M16 16V10.5C16 10.3674 16.0527 10.2402 16.1464 10.1464C16.2402 10.0527 16.3674 10 16.5 10C16.6326 10 16.7598 10.0527 16.8536 10.1464C16.9473 10.2402 17 10.3674 17 10.5V16H22.5C22.6326 16 22.7598 16.0527 22.8536 16.1464C22.9473 16.2402 23 16.3674 23 16.5C23 16.6326 22.9473 16.7598 22.8536 16.8536C22.7598 16.9473 22.6326 17 22.5 17H17V22.5C17 22.6326 16.9473 22.7598 16.8536 22.8536C16.7598 22.9473 16.6326 23 16.5 23C16.3674 23 16.2402 22.9473 16.1464 22.8536C16.0527 22.7598 16 22.6326 16 22.5V17H10.5C10.3674 17 10.2402 16.9473 10.1464 16.8536C10.0527 16.7598 10 16.6326 10 16.5C10 16.3674 10.0527 16.2402 10.1464 16.1464C10.2402 16.0527 10.3674 16 10.5 16H16Z"

                                              fill="#FE6F00" stroke="#FE6F00"/>

                                    </svg>



                                </div>



                            </div>





                        </div>



                    </div>

                    <div v-else>



                        <div @click="setDeliveryMethod(method.code)"



                             class="OrderCheckout__deliveryMethods-item">



                            <div :class="{'OrderCheckout__checkbox' : true, 'OrderCheckout__checkbox--active' : method.selected}">



                            </div>



                            <div class="OrderCheckout__deliveryMethods-item-content">



                                <div class="OrderCheckout__deliveryMethods-item-content-title"



                                     v-if="method.title"



                                     v-html="method.title">



                                </div>





                                <div class="OrderCheckout__deliveryMethods-item-content-text"



                                     v-if="method.code === 'courierLenRegion'">



                                    <div v-if="delivery.courierDeliveryCost">Стоимость: <span

                                                v-html="delivery.courierDeliveryCost"></span> р.



                                    </div>



                                    <div v-else>Стоимость: бесплатно до подъезда.</div>



                                </div>



                                <div v-else>



                                    <div class="OrderCheckout__deliveryMethods-item-content-text"

                                         v-if="method.text"

                                         v-html="method.text">

                                    </div>



                                </div>





                                <div class="OrderCheckout__deliveryMethods-item-content-message"



                                     v-if="method.message">



                                    <img data-src=""



                                         src="/local/components/elar/order.checkout/templates/.default/img/warning.svg"



                                         alt=""



                                         class="OrderCheckout__deliveryMethods-item-content-message-icon">



                                    <div class="OrderCheckout__deliveryMethods-item-content-message-text"



                                         v-html="method.message">



                                    </div>



                                </div>



                            </div>



                        </div>



                    </div>





                </div>



            </div>



        </div>



        <div v-if="selected.deliveryMethod.code !== 'pickupLenRegion'">

            <div v-if="selected.deliveryMethod.id" data-id="deliveryAddress" @click="showBox.deliveryAddress = true"

                 class="js_scrollTo checkoutBoxButton">Дальше

            </div>

            <div v-else class="checkoutBoxButton checkoutBoxButton__disabled">Дальше</div>

        </div>

        <div v-else>

            <div v-if="selected.deliveryMethod.id" data-id="paymentMethodsBox" @click="showBox.paymentMethods = true"

                 class="js_scrollTo checkoutBoxButton">Дальше

            </div>

            <div v-else class="checkoutBoxButton checkoutBoxButton__disabled">Дальше</div>

        </div>





    </div>



    <div id="deliveryAddress"

         v-if="selected.deliveryMethod.code && selected.deliveryMethod.code !== 'pickupLenRegion' && showBox.deliveryAddress"

         class="checkoutBox">



        <div class="cart__title checkoutBox__title checkoutBox__title_border">Адрес доставки</div>



        <div class="OrderCheckout__deliveryPoint">





            <div v-if="delivery.transport.methods && selected.deliveryMethod.code === 'transportCompany'"

                 class="OrderCheckout__delivery-point-transport">

                <div class="OrderCheckout__select">

                    <div class="OrderCheckout__select-label">

                        <span v-if="selected.deliveryTransportCompany.title"

                              v-html="selected.deliveryTransportCompany.title"></span>

                        <span v-else>Выберите транспортную компанию</span>

                    </div>

                    <div class="OrderCheckout__select-label-content">



                        <div class="OrderCheckout__delivery-point-transport-items">



                            <div v-for="method in delivery.transport.methods"

                                 @click="setDeliveryTransportCompany(method)"

                                 :class="'OrderCheckout__delivery-point-transport-item' + ' OrderCheckout__delivery-point-transport-item_'+method.code">

                                <img v-if="method.img" :src="method.img" alt=""

                                     class="OrderCheckout__delivery-point-transport-item-image"

                                     data-src="">

                                <div class="OrderCheckout__delivery-point-transport-item-title"

                                     v-html="method.title"></div>

                            </div>



                        </div>



                    </div>

                </div>

                <div v-if="selected.deliveryTransportCompany.code">

                    <div class="OrderCheckout__input-wrapper">

                        <div v-if="!selected.deliveryAddressInfo.pointAddress" class="OrderCheckout__input-title">Адрес

                            пункта

                            самовывоза<span>*</span></div>

                        <input v-model="selected.deliveryAddressInfo.pointAddress" class="OrderCheckout__input"

                               autocomplete="off"

                               maxlength="64">

                    </div>

                    <div v-if="delivery.transport.times" class="OrderCheckout__select">

                        <span v-if="selected.deliveryAddressInfo.deliveryTime" class="OrderCheckout__select-sub-title">Пожелание по времени доставки</span>

                        <div class="OrderCheckout__select-label">

                        <span v-if="selected.deliveryAddressInfo.deliveryTime"

                              v-html="selected.deliveryAddressInfo.deliveryTime"></span>

                            <span v-else>Пожелание по времени доставки</span>

                        </div>

                        <div class="OrderCheckout__select-label-content">



                            <div class="OrderCheckout__deliveryTimes">



                                <div :class="{'OrderCheckout__deliveryTime' : true, 'OrderCheckout__deliveryTime--active' : time === selected.deliveryAddressInfo.deliveryTime }"

                                     v-html="time"

                                     @click="setDeliveryTime(time)"

                                     v-for="time in delivery.transport.times">

                                </div>



                            </div>



                        </div>

                    </div>

                    <div @click="setDeliveryAnyBuyer()" v-if="selected.deliveryAddressInfo"

                         class="OrderCheckout__deliveryAnyBuyer">

                        <div :class="{'OrderCheckout__checkbox' : true, 'OrderCheckout__checkbox--active' : selected.deliveryAddressInfo.deliveryAnyBuyer}">

                        </div>

                        <div class="OrderCheckout__deliveryAnyBuyer-title">Получит другой человек</div>

                    </div>

                    <div v-if="selected.deliveryAddressInfo.deliveryAnyBuyer">



                        <div class="OrderCheckout__input-wrapper">

                            <div v-if="!selected.deliveryAddressInfo.deliveryAnyBuyerName"

                                 class="OrderCheckout__input-title">

                                Имя получателя<span>*</span></div>

                            <input v-model="selected.deliveryAddressInfo.deliveryAnyBuyerName"

                                   class="OrderCheckout__input"

                                   autocomplete="off"

                                   maxlength="64">

                        </div>



                        <div class="OrderCheckout__input-wrapper">

                            <div v-if="!selected.deliveryAddressInfo.deliveryAnyBuyerPhone"

                                 class="OrderCheckout__input-title">

                                Телефон получателя<span>*</span></div>

                            <input v-model="selected.deliveryAddressInfo.deliveryAnyBuyerPhone"

                                   class="OrderCheckout__input phone"

                                   autocomplete="off"

                                   maxlength="13">

                        </div>



                    </div>

                </div>



            </div>



            <div v-if="selected.deliveryMethod.code === 'courierLenRegion'"

                 class="OrderCheckout__delivery-point-transport">





                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!selected.deliveryAddressInfo.street" class="OrderCheckout__input-title">

                        Улица<span>*</span></div>

                    <input v-model="selected.deliveryAddressInfo.street" class="OrderCheckout__input"

                           autocomplete="off"

                           maxlength="64">

                </div>

                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!selected.deliveryAddressInfo.house" class="OrderCheckout__input-title">Дом<span>*</span>

                    </div>

                    <input v-model="selected.deliveryAddressInfo.house" class="OrderCheckout__input"

                           autocomplete="off"

                           maxlength="64">

                </div>

                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!selected.deliveryAddressInfo.entrance" class="OrderCheckout__input-title">

                        Подъезд<span>*</span></div>

                    <input v-model="selected.deliveryAddressInfo.entrance" class="OrderCheckout__input"

                           autocomplete="off"

                           maxlength="64">

                </div>

                <div class="OrderCheckout__input-wrapper">

                    <div v-if="!selected.deliveryAddressInfo.comment" class="OrderCheckout__input-title">Комментарий

                    </div>

                    <input v-model="selected.deliveryAddressInfo.comment" class="OrderCheckout__input"

                           autocomplete="off"

                           maxlength="64">

                </div>



                <div class="cart__title checkoutBox__title checkoutBox__title_border">Время доставки</div>



                <div v-if="delivery.transport.times" class="OrderCheckout__select">

                    <div class="OrderCheckout__select-label">

                        <span v-if="selected.deliveryAddressInfo.deliveryTime"

                              v-html="selected.deliveryAddressInfo.deliveryTime"></span>

                        <span v-else>Пожелание по времени доставки</span>

                    </div>

                    <div class="OrderCheckout__select-label-content">



                        <div class="OrderCheckout__deliveryTimes">



                            <div class="OrderCheckout__deliveryTime"

                                 v-html="time"

                                 @click="setDeliveryTime(time)"

                                 v-for="time in delivery.transport.times">

                            </div>



                        </div>



                    </div>

                </div>

                <div @click="setDeliveryAnyBuyer()" v-if="selected.deliveryAddressInfo"

                     class="OrderCheckout__deliveryAnyBuyer">

                    <div :class="{'OrderCheckout__checkbox' : true, 'OrderCheckout__checkbox--active' : selected.deliveryAddressInfo.deliveryAnyBuyer}">

                    </div>

                    <div class="OrderCheckout__deliveryAnyBuyer-title">Получит другой человек</div>

                </div>

                <div v-if="selected.deliveryAddressInfo.deliveryAnyBuyer">



                    <div class="OrderCheckout__input-wrapper">

                        <div v-if="!selected.deliveryAddressInfo.deliveryAnyBuyerName"

                             class="OrderCheckout__input-title">

                            Имя получателя<span>*</span></div>

                        <input v-model="selected.deliveryAddressInfo.deliveryAnyBuyerName"

                               class="OrderCheckout__input"

                               autocomplete="off"

                               maxlength="64">

                    </div>



                    <div class="OrderCheckout__input-wrapper">

                        <div v-if="!selected.deliveryAddressInfo.deliveryAnyBuyerPhone"

                             class="OrderCheckout__input-title">

                            Телефон получателя<span>*</span></div>

                        <input v-model="selected.deliveryAddressInfo.deliveryAnyBuyerPhone"

                               class="OrderCheckout__input"

                               autocomplete="off"

                               maxlength="64">

                    </div>



                </div>



            </div>





        </div>



        <div class="checkoutBoxButton js_scrollTo" data-id="OrderCheckout__paymentMethods"

             @click="showBox.paymentMethods = true">Дальше

        </div>



    </div>



    <div id="paymentMethodsBox" v-if="payment.methods && showBox.paymentMethods" class="checkoutBox">



        <div class="cart__title checkoutBox__title">Способ оплаты</div>



        <div id="OrderCheckout__paymentMethods" class="OrderCheckout__paymentMethods">



            <div class="OrderCheckout__paymentMethods-items">

                <div @click="setPaymentMethod(method.code)"

                     v-for="method in payment.methods"

                     v-if="method.personType === personType"





                     :class="{

                     'OrderCheckout__paymentMethods-item' : true,

                     'OrderCheckout__paymentMethods-item--center' : selected.deliveryMethod.code !== 'transportCompany',

                     'OrderCheckout__paymentMethods-item--hide' : selected.deliveryMethod.code != 'transportCompany' && method.code === 'cash'

                     }">



                    <div :class="{'OrderCheckout__checkbox' : true, 'OrderCheckout__checkbox--active' : method.selected}">

                    </div>



                    <img :class="'OrderCheckout__paymentMethods-item-image-'+method.code" data-src="" :src="method.image" alt="">



                    <div v-if="selected.deliveryMethod.code === 'transportCompany'"></div>



                    <div class="OrderCheckout__paymentMethods-item-info"

                         v-if="selected.deliveryMethod.code === 'transportCompany'">

                        <div class="OrderCheckout__paymentMethods-item-info-message"

                             v-if="method.message">

                            <img data-src=""

                                 src="/local/components/elar/order.checkout/templates/.default/img/warning.svg" alt=""

                                 class="OrderCheckout__paymentMethods-item-info-message-icon">

                            <div v-html="method.message"

                                 class="OrderCheckout__paymentMethods-item-info-message-text"></div>

                        </div>

                        <div class="OrderCheckout__paymentMethods-item-info-text"

                             v-if="method.text"

                             v-html="method.text">

                        </div>

                    </div>



                </div>

            </div>



        </div>





        <div v-if="selected.paymentMethod.id && personType === 'fiz'"

             class="OrderCheckout__deliveryMethods-item-content-message">

            <img data-src="" src="/local/components/elar/order.checkout/templates/.default/img/warning.svg" alt=""

                 class="OrderCheckout__deliveryMethods-item-content-message-icon">

            <div class="OrderCheckout__deliveryMethods-item-content-message-text">

                <div>Заказ необходимо оплатить в течении 2-х дней. После создания заказа.</div>

            </div>

        </div>



    </div>



</div>





<input type="hidden" class="js_createOrderWatcher" value="0">



<script>

    $(function () {

        new Vue({

            el: '.OrderCheckout',

            data: {

                minSum: <?=$minSum?>,

                order: {

                    sum: 0

                },

                showBox: {

                    deliveryMethods: false,

                    deliveryAddress: false,

                    paymentMethods: false

                },

                personType: 'fiz',

                userId: <?=$user['id']?>,

                person: {

                    fiz: {

                        lastName: '<?=$user['lastName']?>',

                        email: '<?=$user['email']?>',

                        phone: '<?=$user['phone']?>',

                        name: '<?=$user['name']?>',

                        patronymic: '<?=$user['patronymic']?>',

                    },

                    legal: {

                        companyName: '<?=$user['companyName']?>',

                        inn: '<?=$user['inn']?>',

                        kpp: '<?=$user['kpp']?>',

                        contactPerson: '<?=$user['name']?>',

                        phone: '<?=$user['phone']?>',

                        email: '<?=$user['email']?>',

                    }

                },

                selected: {

                    deliveryMethod: {

                        id: 0,

                        code: ''

                    },

                    deliveryTransportCompany: {

                        code: '',

                        title: '',

                    },

                    deliveryAddressInfo: {

                        pointAddress: '',

                        deliveryTime: '',

                        deliveryAnyBuyer: false,

                        deliveryAnyBuyerName: '',

                        deliveryAnyBuyerPhone: '',

                        street: '',

                        house: '',

                        entrance: '',

                        comment: '',

                    },

                    paymentMethod: {

                        id: 0,

                        code: ''

                    }

                },

                delivery: {

                    methods: <?=$deliveryMethods?>,

                    courierDeliveryCost: 0,

                    transport: {

                        methods: <?=$deliveryTransportMethods?>,

                        times: <?=$deliveryTransportTimes?>

                    }

                },

                payment: {

                    methods: <?=$paymentMethods?>

                }

            },

            methods: {

                isValidEmail(email) {
                    const emailPattern = /^[A-Z0-9._%+-]+@[A-Z0-9-]+.+.[A-Z]{2,4}$/i;
                    return emailPattern.test(email);
                },

                setDeliveryAnyBuyer() {

                    if (!this.selected.deliveryAddressInfo.deliveryAnyBuyer) {

                        this.selected.deliveryAddressInfo.deliveryAnyBuyer = true;

                    } else {

                        this.selected.deliveryAddressInfo.deliveryAnyBuyer = false;

                    }

                },



                setDeliveryTime(time) {

                    this.selected.deliveryAddressInfo.deliveryTime = time;

                },



                setDeliveryTransportCompany(company) {

                    this.selected.deliveryTransportCompany.title = company.title;

                    this.selected.deliveryTransportCompany.code = company.code;

                },



                setPersonType(type) {

                    this.personType = type;

                    this.setDeliveryMethod('');

                    this.showBox.deliveryMethods = false;

                    this.showBox.paymentMethods = false;



                    this.setPaymentMethod(0);



                    $('.js_createOrder').addClass('js_createOrder--disabled');



                },



                setDeliveryMethod(code) {



                    this.delivery.methods.map(item => {

                        item.selected = false;

                        this.selected.deliveryMethod.id = 0;

                        this.selected.deliveryMethod.code = '';

                        return item;

                    });



                    this.delivery.methods.map(item => {

                        if (code === item.code) {

                            item.selected = true;

                            this.selected.deliveryMethod.id = item.id;

                            this.selected.deliveryMethod.code = item.code;





                            if (this.selected.deliveryMethod.code === 'courierLenRegion') {

                                $('.orderSummaryDelivery').hide();

                                $('.order__block__container-delivery').remove();

                                if (!$('.order__block__container-delivery').length) {

                                    $('.order__block__container__itog').before('<div class="order__block__container order__block__container-delivery"><div class="order__block__container__text">Доставка</div> <div class="order__block__container__border"></div> <div class="order__block__container__text" data-entity="basket-total-price">' + this.delivery.courierDeliveryCost + ' ₽</div> </div>')

                                }

                            } else if (this.selected.deliveryMethod.code === 'pickupLenRegion') {

                                $('.orderSummaryDelivery').hide();

                                $('.order__block__container-delivery').remove();

                                if (!$('.order__block__container-delivery').length) {

                                    $('.order__block__container__itog').before('<div class="order__block__container order__block__container-delivery"><div class="order__block__container__text">Доставка</div> <div class="order__block__container__border"></div> <div class="order__block__container__text" data-entity="basket-total-price">бесплатно</div> </div>')

                                }

                            } else {

                                $('.order__block__container-delivery').remove();

                                $('.orderSummaryDelivery').show();

                                $('.orderSummaryDelivery__title').show();

                                $('.orderSummaryDelivery__value').html(item.price.text);

                            }



                        }

                        return item;

                    });



                },



                setPaymentMethod(code) {



                    this.payment.methods.map(item => {

                        item.selected = false;

                        this.selected.paymentMethod.id = 0;

                        this.selected.paymentMethod.code = '';

                        return item;

                    });



                    this.payment.methods.map(item => {

                        if (code === item.code) {

                            item.selected = true;

                            this.selected.paymentMethod.id = item.id;

                            this.selected.paymentMethod.code = item.code;

                        }

                        return item;

                    });



                    $('.js_createOrder--disabled').removeClass('js_createOrder--disabled');



                },



                createOrder() {



                    $('.cart').css({'opacity': 0.5, 'pointer-events': 'none'});



                    const data = {

                        userId: this.userId,

                        personType: this.personType,

                        person: this.person,

                        selected: this.selected,

                        courierDeliveryCost: this.delivery.courierDeliveryCost

                    };



                    $.ajax({

                        url: '/local/components/elar/order.checkout/api/createOrder.php',

                        method: 'post',

                        dataType: 'json',

                        data: data,

                        success: function (res) {



                            if (res.status === 'error') {

                                alert(res.errorMessage);

                                $('.cart').css({'opacity': 1, 'pointer-events': 'all'});

                            } else if (res.status === 'ok') {

                                window.location.href = res.data.url;

                            } else {

                                alert('ServerError: [/local/components/elar/order.checkout/api/createOrder.php]');

                            }



                        }

                    });



                    console.log(data);

                },



                orderSumSetter() {

                    setInterval(() => {

                        this.order.sum = $('[data-entity="basket-total-price"]').html();

                        this.order.sum = this.order.sum.split('₽')[0];

                        this.order.sum = this.order.sum.replace('&nbsp;', '');

                        this.order.sum = Number(this.order.sum);



                        if (this.order.sum > 5000) {

                            this.delivery.courierDeliveryCost = 0

                        } else {

                            this.delivery.courierDeliveryCost = 1500

                        }





                        if (this.minSum.legal.value > this.order.sum && this.personType === 'legal') {

                            if (!$('.minSumSummaryLegalError').text().length) {

                                $('.js_createOrder').before('<div class="minSumSummaryLegalError"> <div class="minSumSummaryLegalError__content"> <div class="minSumSummaryLegalError__content-title"> Минимальная сумма заказа для юридических лиц <span>' + this.minSum.legal.value + '</span> <span>₽</span> </div> <div class="minSumSummaryLegalError__content-text"> Пожалуйста, добавьте товаров в заказ </div> </div> <svg width="50" height="50" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg"> <path fill-rule="evenodd" clip-rule="evenodd" d="M25 50C38.8071 50 50 38.8071 50 25C50 11.1929 38.8071 0 25 0C11.1929 0 0 11.1929 0 25C0 38.8071 11.1929 50 25 50ZM25 47.6843C12.4718 47.6843 2.31567 37.5282 2.31567 25C2.31567 12.4718 12.4718 2.31567 25 2.31567C37.5282 2.31567 47.6843 12.4718 47.6843 25C47.6843 37.5282 37.5282 47.6843 25 47.6843ZM26.2203 12.5072C25.5216 12.1811 24.7231 12.1412 23.9954 12.3959L23.8664 12.441C22.8349 12.8021 22.0501 13.6518 21.7719 14.7086L21.6803 15.0569C21.5311 15.624 21.5094 16.2171 21.6169 16.7936L23.3198 25.9273C23.4253 26.4934 23.7745 26.9845 24.2745 27.2703C24.8576 27.6035 25.5781 27.6135 26.1747 27.2954C26.7378 26.995 27.124 26.4406 27.2092 25.8123L28.3505 17.3949C28.4712 16.5052 28.351 15.5993 28.0026 14.7718L27.6934 14.0376C27.4091 13.3624 26.8841 12.817 26.2203 12.5072ZM23.2088 10.1486C24.5232 9.68859 25.9653 9.76072 27.2271 10.3496C28.4261 10.9091 29.3744 11.8942 29.8878 13.1136L30.197 13.8479C30.7106 15.0678 30.8877 16.4032 30.7099 17.7148L29.5686 26.1322C29.38 27.5229 28.5298 28.7377 27.2951 29.3962C25.9805 30.0973 24.3907 30.0789 23.0932 29.3375C21.986 28.7048 21.2129 27.6173 20.9792 26.3637L19.2763 17.23C19.1043 16.3075 19.1389 15.3584 19.3777 14.4509L19.4694 14.1027C19.9488 12.2809 21.3017 10.8161 23.0798 10.1938L23.2088 10.1486ZM29.1631 35.5151C29.1631 37.7067 27.3864 39.4834 25.1948 39.4834C23.0032 39.4834 21.2266 37.7067 21.2266 35.5151C21.2266 33.3235 23.0032 31.5469 25.1948 31.5469C27.3864 31.5469 29.1631 33.3235 29.1631 35.5151ZM23.3461 35.5151C23.3461 36.5362 24.1738 37.3639 25.1948 37.3639C26.2158 37.3639 27.0435 36.5362 27.0435 35.5151C27.0435 34.4941 26.2158 33.6664 25.1948 33.6664C24.1738 33.6664 23.3461 34.4941 23.3461 35.5151Z" fill="#EB0038"/> </svg> </div>');

                            }

                            $('.minSumSummaryLegalError').show();

                        } else {

                            $('.minSumSummaryLegalError').hide();

                        }



                    }, 700);

                }

            },

            created() {



                $(document).on('change', '.js_createOrderWatcher', () => {

                    this.createOrder();

                });





                this.orderSumSetter();





                $(document).on('click', '.quantity__container__operator', () => {

                    setTimeout(() => {

                        this.setDeliveryMethod(this.selected.deliveryMethod.code);

                    }, 700);

                });



                $(document).on('change', '.quantity__container__counter', () => {

                    setTimeout(() => {

                        this.setDeliveryMethod(this.selected.deliveryMethod.code);

                    }, 700);

                });





            }

        });



        setTimeout(function () {

            $('[data-id="OrderCheckout__person"]').click();

        });



    });

</script>