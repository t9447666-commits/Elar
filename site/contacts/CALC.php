<script language="JavaScript">
	function pre_calculate() {
		var Good = 0;
		var Best = 0;
		var kodek = document.getElementById("kodek").options[document.getElementById("kodek").selectedIndex].value;
		var kadr = document.getElementById("kadr").options[document.getElementById("kadr").selectedIndex].value;
		var system_k = document.getElementById("system").options[document.getElementById("system").selectedIndex].value;
		if (kodek == "2") intence = document.getElementById("intence").options[document.getElementById("intence").selectedIndex].value;
		else intence = '0';
		if (kodek != '' && kadr != '' && system_k != '' && intence != '') {
			if (kodek == "1") {
				if (kadr == "8") {
					if (system_k == "1") {
						Good = 2.5;
						Best = 3;
					}
					if (system_k == "2") {
						Good = 5.5;
						Best = 7.5;
					}
					if (system_k == "3") {
						Good = 13;
						Best = 15;
					}
					if (system_k == "4") {
						Good = 19;
						Best = 23;
					}
					if (system_k == "5") {
						Good = 30;
						Best = 36;
					}
				}
				if (kadr == "12") {
					if (system_k == "1") {
						Good = 4;
						Best = 4.5;
					}
					if (system_k == "2") {
						Good = 8;
						Best = 11;
					}
					if (system_k == "3") {
						Good = 19;
						Best = 23;
					}
					if (system_k == "4") {
						Good = 31;
						Best = 35;
					}
					if (system_k == "5") {
						Good = 48;
						Best = 54;
					}
				}
				if (kadr == "25") {
					if (system_k == "1") {
						Good = 7;
						Best = 9;
					}
					if (system_k == "2") {
						Good = 16;
						Best = 22;
					}
					if (system_k == "3") {
						Good = 38;
						Best = 46;
					}
					if (system_k == "4") {
						Good = 54;
						Best = 69;
					}
					if (system_k == "5") {
						Good = 84;
						Best = 108;
					}
				}
			}
			if (kodek == "2") {
				if (intence == "1") {
					if (kadr == "8") {
						if (system_k == "1") {
							Good = 2;
							Best = 2.5;
						}
						if (system_k == "2") {
							Good = 4;
							Best = 6;
						}
						if (system_k == "3") {
							Good = 5;
							Best = 7;
						}
						if (system_k == "4") {
							Good = 6;
							Best = 8;
						}
						if (system_k == "5") {
							Good = 7;
							Best = 9;
						}
					}
					if (kadr == "12") {
						if (system_k == "1") {
							Good = 3;
							Best = 4;
						}
						if (system_k == "2") {
							Good = 6;
							Best = 8;
						}
						if (system_k == "3") {
							Good = 7;
							Best = 9;
						}
						if (system_k == "4") {
							Good = 8;
							Best = 10;
						}
						if (system_k == "5") {
							Good = 10;
							Best = 12;
						}
					}
					if (kadr == "25") {
						if (system_k == "1") {
							Good = 4;
							Best = 8;
						}
						if (system_k == "2") {
							Good = 8;
							Best = 12;
						}
						if (system_k == "3") {
							Good = 11;
							Best = 14;
						}
						if (system_k == "4") {
							Good = 12;
							Best = 16;
						}
						if (system_k == "5") {
							Good = 14;
							Best = 18;
						}
					}
				}
				if (intence == "2") {
					if (kadr == "8") {
						if (system_k == "1") {
							Good = 1;
							Best = 1.5;
						}
						if (system_k == "2") {
							Good = 1.5;
							Best = 2;
						}
						if (system_k == "3") {
							Good = 2;
							Best = 2.5;
						}
						if (system_k == "4") {
							Good = 2;
							Best = 3;
						}
						if (system_k == "5") {
							Good = 3;
							Best = 4;
						}
					}
					if (kadr == "12") {
						if (system_k == "1") {
							Good = 1.5;
							Best = 2;
						}
						if (system_k == "2") {
							Good = 2;
							Best = 2.5;
						}
						if (system_k == "3") {
							Good = 2.5;
							Best = 3;
						}
						if (system_k == "4") {
							Good = 3;
							Best = 4;
						}
						if (system_k == "5") {
							Good = 4;
							Best = 6;
						}
					}
					if (kadr == "25") {
						if (system_k == "1") {
							Good = 2.5;
							Best = 3;
						}
						if (system_k == "2") {
							Good = 3;
							Best = 4;
						}
						if (system_k == "3") {
							Good = 4;
							Best = 6;
						}
						if (system_k == "4") {
							Good = 6;
							Best = 10;
						}
						if (system_k == "5") {
							Good = 8;
							Best = 12;
						}
					}
				}
			}
		}
		else {
			alert("Введены не все данные.");
		}

		document.getElementById("good_r").value = Good;
		document.getElementById("best_r").value = Best;
		document.getElementById("good_s").innerHTML = Good;
		document.getElementById("best_s").innerHTML = Best;
		document.getElementById("best_t").value = Best;
		document.getElementById('good_t').value = document.getElementById('good_r').value;
	}

	function calculate() {
		var Good = Number(document.getElementById("good_t").value);
		var Best = Number(document.getElementById("best_t").value);
		var N = Number(Math.abs(document.calc.N.value));
		var B = Number(Math.abs(document.calc.B.value));
		var disk_good = Number(((Math.abs(Good) / 8) * N * B * 88400) / 1024).toFixed(2);
		var disk_best = Number(((Math.abs(Best) / 8) * N * B * 88400) / 1024).toFixed(2);

		var bytegood = bytebest = " ГБ";
		if (disk_good > 1000) {
			disk_good = Number(disk_good / 1000).toFixed(2) + "";
			bytegood = " ТБ";
		}
		if (disk_best > 1000) {
			disk_best = Number(disk_best / 1000).toFixed(2) + "";
			bytebest = " ТБ";
		}
		disk_good = disk_good.replace('.', ',');
		disk_best = disk_best.replace('.', ',');
		document.getElementById("disk_good").innerHTML = disk_good + bytegood;
		document.getElementById("disk_best").innerHTML = disk_best + bytebest;
	}

	function calculate_disk() {
		var Good = document.getElementById("good_t").value;
		var Best = document.getElementById("best_t").value;
		var disk_good_count = 0;
		var disk_best_count = 0;
		var server_good_count = 0;
		var server_best_count = 0;
		var N = Math.abs(document.calc.N.value); //камеры кол-во
		var B = Math.abs(document.calc.B.value); // сутки кол-во
		var Tb_good = Tb_best = Math.abs(document.calc.hdd_tb.value) * 1000; // емкость дисков

		var disk_good = Number(((Math.abs(Good) / 8) * N * B * 88400) / 1024).toFixed(0);
		var disk_best = Number(((Math.abs(Best) / 8) * N * B * 88400) / 1024).toFixed(0);
		if (disk_good > 1000) {
			disk_good = disk_good / 1000;
			Tb_good = Math.abs(document.calc.hdd_tb.value); // емкость дисков
		}
		if (disk_best > 1000) {
			disk_best = disk_best / 1000;
			Tb_best = Math.abs(document.calc.hdd_tb.value); // емкость дисков
		}
		var new_count_disc_good = Math.ceil(Math.abs(disk_good) / Tb_good);
		var new_count_disc_best = Math.ceil(Math.abs(disk_best) / Tb_best);

		if (Math.round(Good * N) - (Good * N) < 0) {
			disk_good_c = Math.round(Good * N) + 1;
		} else {
			disk_good_c = Math.round(Good * N)
		}
		if (Math.round(Best * N) - (Best * N) < 0) {
			disk_best_c = Math.round(Best * N) + 1;
		} else {
			disk_best_c = Math.round(Best * N)
		}
		if (disk_good_c > 310) {
			gct = disk_good_c;
			if (Math.round(gct / 310) - (gct / 310) < 0) {
				server_good_count = Math.round(gct / 310) + 1;
			} else {
				server_good_count = Math.round(gct / 310)
			}
			if (Math.round(gct / server_good_count) - (gct / server_good_count) < 0) {
				disk_good_c = Math.round(gct / server_good_count) + 1;
			} else {
				disk_good_c = Math.round(gct / server_good_count)
			}
		} else {
			server_good_count = 1;
		}
		if (disk_best_c > 310) {
			bct = disk_best_c;
			if (Math.round(bct / 310) - (bct / 310) < 0) {
				server_best_count = Math.round(bct / 310) + 1;
			} else {
				server_best_count = Math.round(bct / 310)
			}
			if (Math.round(bct / server_best_count) - (bct / server_best_count) < 0) {
				disk_best_c = Math.round(bct / server_best_count) + 1;
			} else {
				disk_best_c = Math.round(bct / server_best_count)
			}
		} else {
			server_best_count = 1;
		}
		if (disk_good_c < 64) {
			disk_good_count = 1;
		}
		if (disk_best_c < 64) {
			disk_best_count = 1;
		}
		if (disk_good_c >= 64 && disk_good_c < 96) {
			disk_good_count = 2;
		}
		if (disk_best_c >= 64 && disk_best_c < 96) {
			disk_best_count = 2;
		}
		if (disk_good_c >= 96 && disk_good_c < 136) {
			disk_good_count = 3;
		}
		if (disk_best_c >= 96 && disk_best_c < 136) {
			disk_best_count = 3;
		}
		if (disk_good_c >= 136 && disk_good_c < 160) {
			disk_good_count = 4;
		}
		if (disk_best_c >= 136 && disk_best_c < 160) {
			disk_best_count = 4;
		}
		if (disk_good_c >= 160 && disk_good_c < 190) {
			disk_good_count = 5;
		}
		if (disk_best_c >= 160 && disk_best_c < 190) {
			disk_best_count = 5;
		}
		if (disk_good_c >= 190 && disk_good_c < 224) {
			disk_good_count = 6;
		}
		if (disk_best_c >= 190 && disk_best_c < 224) {
			disk_best_count = 6;
		}
		if (disk_good_c >= 224 && disk_good_c < 256) {
			disk_good_count = 7;
		}
		if (disk_best_c >= 224 && disk_best_c < 256) {
			disk_best_count = 7;
		}
		if (disk_good_c >= 256 && disk_good_c < 280) {
			disk_good_count = 8;
		}
		if (disk_best_c >= 256 && disk_best_c < 280) {
			disk_best_count = 8;
		}
		if (disk_good_c >= 280 && disk_good_c < 300) {
			disk_good_count = 9;
		}
		if (disk_best_c >= 280 && disk_best_c < 300) {
			disk_best_count = 9;
		}
		if (disk_good_c >= 300 && disk_good_c <= 310) {
			disk_good_count = 10;
		}
		if (disk_best_c >= 300 && disk_best_c <= 310) {
			disk_best_count = 10;
		}

		if (disk_good_count < new_count_disc_good)
			disk_good_count = new_count_disc_good;
		if (disk_best_count < new_count_disc_best)
			disk_best_count = new_count_disc_best;

		server_good_count = Math.ceil(disk_good_count / 10);
		server_best_count = Math.ceil(disk_best_count / 10);

		document.getElementById("disk_good_count").innerHTML = disk_good_count;
		document.getElementById("disk_best_count").innerHTML = disk_best_count;
		document.getElementById("server_good_count").innerHTML = server_good_count;
		document.getElementById("server_best_count").innerHTML = server_best_count;
	}

	function check(contents) {
		if (((contents / contents) != 1) && (contents != 0)) {
			alert('В формах можно использовать только целые или дробные числа!');
			return false;
		}
		else
			return true;
	}

	function get_system(s_value) {
		if (s_value != '') {
			$('#kadr').attr('disabled', false);
			$('#kadr').ikSelect('enable');
		}
		else {
			alert("Выберите разрешение камеры.");
			$('#kadr').attr('disabled', true);
			$('#kadr').ikSelect('disable');
		}
		//$('#intense_text_3').hide();
		//$('#intense_text_2').hide();
		if (document.getElementById("kodek").options[document.getElementById("kodek").selectedIndex].value == "1" && document.getElementById("kadr").options[document.getElementById("kadr").selectedIndex].value != "") {
			$('#intence').attr('disabled', true);
			$('#intence').ikSelect('disable');
			pre_calculate();
			calculate();
			document.getElementById("intence").options[0].selected = true;
		}

		if (document.getElementById("intence").options[document.getElementById("intence").selectedIndex].value != "" && document.getElementById("kodek").options[document.getElementById("kodek").selectedIndex].value == "2") {
			$('#intence').attr('disabled', false);
			$('#intence').ikSelect('enable');
			$('#rasschet_diska').show();
			pre_calculate();
			calculate();
			calculate_disk();
		}
	}

	function get_kadr(s_value) {
		if (s_value != '') {
			$('#kodek').attr('disabled', false);
			$('#kodek').ikSelect('enable');
		}
		else {
			alert("Выберете количество кадров.");
			$('#kodek').attr('disabled', true);
			$('#kodek').ikSelect('disable');
		}
		//$('#rasschet_diska').hide();
		if (document.getElementById("kodek").options[document.getElementById("kodek").selectedIndex].value == "1") {
			$('#intence').attr('disabled', true);
			$('#intence').ikSelect('disable');
			pre_calculate();
			calculate();
			calculate_disk();
			document.getElementById("intence").options[0].selected = true;
		}

		if (document.getElementById("intence").options[document.getElementById("intence").selectedIndex].value != "" && document.getElementById("kodek").options[document.getElementById("kodek").selectedIndex].value == "2") {
			$('#intence').attr('disabled', false);
			$('#intence').ikSelect('enable');
			$('#rasschet_diska').show();
			pre_calculate();
			calculate();
			calculate_disk();
		}
		//$('#intense_text_3').hide();
		//$('#intense_text_2').hide();
	}

	function get_kodek(s_value) {
		if (s_value == '2') {
			$('#intence').attr('disabled', false);
			$('#intence').ikSelect('enable');
			if (document.getElementById("intence").options[document.getElementById("intence").selectedIndex].value != "") pre_calculate();
			$('#rasschet_diska').hide();
			$('#intense_text').show();
			$('#intense_text_2').show();
			$('#intense_text_3').hide();
			if (document.getElementById("intence").options[document.getElementById("intence").selectedIndex].value != "") {
				$('#intence').attr('disabled', false);
				$('#intence').ikSelect('enable');
				$('#rasschet_diska').show();
				get_intence(document.getElementById("intence").options[document.getElementById("intence").selectedIndex].value);
				pre_calculate();
				calculate();
				calculate_disk();
			}
		}
		if (s_value == '') {
			alert("Выберете количество кадров.");
			$('#intence').attr('disabled', true);
			$('#intence').ikSelect('disable');
			$('#video_1').hide();
			$('#video_2').hide();
			$('#rasschet_diska').hide();
			$('#intense_text').hide();
			$('#intense_text_2').hide();
			$('#intense_text_3').hide();
			document.getElementById("intence").options[0].selected = true;
		}
		if (s_value == '1') {
			pre_calculate();
			$('#intence').attr('disabled', true);
			$('#intence').ikSelect('reset');
			$('#intence').ikSelect('disable');
			$('#video_1').hide();
			$('#video_2').hide();
			$('#rasschet_diska').show();
			$('#intense_text').hide();
			$('#intense_text_2').show();
			$('#intense_text_3').show();
			calculate();
			calculate_disk();
		}
	}

	function get_intence(s_value) {
		if (s_value == 1) {
			$('#video_1').show();
			$('#video_2').hide();
		}
		if (s_value == 2) {
			$('#video_2').show();
			$('#video_1').hide();
		}
		if (s_value != '') {
			pre_calculate();
			$('#intense_text').show();
			$('#intense_text_3').show();
			$('#rasschet_diska').show();
			calculate();
			calculate_disk();
		}
		else {
			alert("Выберете интенсивность.");
			$('#video_1').hide();
			$('#video_2').hide();
			$('#rasschet_diska').hide();
			$('#intense_text').hide();
			$('#intense_text_2').hide();
			$('#intense_text_3').hide();
		}
	}
</script>
<form onsubmit="calculate(); return false;" class="calcul" name="calc" id="calc">
 <br>
 <br>
	<div class="table-wrapper">
		<table class="noborder" width="100%" cellpadding="1" cellspacing="1">
		<tbody>
		<tr>
			<td width="60%">
				<p align="left" style="margin-left: 40px;">
					 Выберите разрешение камеры:
				</p>
			</td>
			<td width="40%" valign="top">
				<select name="system" class="field" id="system" onchange="get_system(this.options[this.selectedIndex].value)" style="margin-right: 45px;" align="right">
					<option value="" class="fieldred">Выбрать...</option>
					<option value="1">D1 (704x576)</option>
					<option value="2">1MP (1280x720)</option>
					<option value="3">2MP (1920х1080)</option>
					<option value="4">3MP</option>
					<option value="5">5MP</option>
				</select>
			</td>
		</tr>
		<tr valign="top">
			<td>
				<p align="left" style="margin-left: 40px;">
					 Выберите частоту кадров
				</p>
			</td>
			<td>
				<select name="kadr" id="kadr" class="field" disabled="" onchange="get_kadr(this.options[this.selectedIndex].value)" align="right">
					<option value="" class="fieldred">Выбрать</option>
					<option value="8">8</option>
					<option value="12">12</option>
					<option value="25">25</option>
				</select>
			</td>
		</tr>
		<tr>
			<td width="60%">
				<p align="left" style="margin-left: 40px;">
					 Выберите кодек:
				</p>
			</td>
			<td width="40%">
				<select name="kodek" class="field" disabled="" id="kodek" onchange="get_kodek(this.options[this.selectedIndex].value)" align="right">
					<option value="" class="fieldred">Выбрать</option>
					<option value="1">MJPEG</option>
					<option value="2">H.264</option>
				</select>
			</td>
		</tr>
		<tr>
			<td width="60%">
				<p align="left" style="margin-left: 40px;">
					 Выберите интенсивность движения:
				</p>
			</td>
			<td width="40%">
				<select name="A" class="field" disabled="" id="intence" onchange="get_intence(this.options[this.selectedIndex].value)" style="margin-right: 74px;" align="right">
					<option value="" class="fieldred">Выбрать...</option>
					<option value="1">максимум движения</option>
					<option value="2">среднее движение</option>
				</select>
			</td>
		</tr>
		<tr>
			<td colspan="2" height="80px" width="444px">
				<div id="intense_text">
					<div class="top-block" style="width: 100%">
						<div class="top-block-top-left">
							<div class="top-block-top-right">
								<div class="top-block-right-bot">
									<div class="top-block-left-bot">
										<p class="block-article">
											 За среднюю интенсивность движения принята сцена с 30% изменениями в кадре и высоким количеством мелких деталей.<br>
 <br>
											 За высокую интенсивность движения принята сцена с более чем 70% изменениями в кадре и большим количеством движущихся мелких деталей.<br>
 <br>
										</p>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</td>
		</tr>
		</tbody>
		</table>
	</div>
	<div id="rasschet_diska">
		<div class="table-wrapper">
			<table cellpadding="0" cellspacing="0" align="center" style="padding-bottom:3px; float:left; width: 100%; border-bottom: 0; text-align: center;">
			<tbody>
			<tr>
				<td width="178px" height="27px" style="padding: 5px 20px; ">
				</td>
				<td colspan="2" width="265px" height="27px" style="padding: 5px 20px; text-align:center; color:#FFFFFF; font-size:12px; background: #1594d8;">
 <strong>Качество</strong>
				</td>
			</tr>
			<tr style="font-size:12px;">
				<td width="178px" height="27px" style="padding: 5px 20px;">
				</td>
				<td width="133px" height="27px" style="color:#FFFFFF; padding: 5px 20px; background: #9ca09f;">
 <strong>Хороший результат</strong>
				</td>
				<td width="132px" height="27px" style="padding: 5px 20px; color:#FFFFFF; background: #9ca09f;">
 <strong>Отличный результат</strong>
				</td>
			</tr>
			</tbody>
			</table>
		</div>
		<div class="table-wrapper">
			<table cellpadding="0" cellspacing="0" align="center" style="padding-bottom:3px; width: 100%; font-size:12px; text-align:left; border-bottom: 0; text-align: center;">
			<tbody>
			<tr>
				<td width="177px" height="38px" style="padding: 5px 20px;">
					<div style="padding-left:20px;">
 <strong>Рекомендуемый битрейт</strong>
					</div>
				</td>
				<td width="133px" height="38px" style="padding: 5px 20px; text-align:center;">
					<div name="Z" value="" id="good_r" onclick="$('#good_t').attr('disabled', false);document.getElementById('good_t').value=document.getElementById('good_r').value">
 <span id="good_s">-</span>
						Mbit/сек
					</div>
				</td>
				<td width="133px" height="38px" style="padding: 5px 20px; text-align:center;">
					<div name="Z" value="" id="best_r" onclick="$('#best_t').attr('disabled', false);document.getElementById('best_t').value=this.value">
 <span id="best_s">-</span>
						Mbit/сек
					</div>
				</td>
			</tr>
			<tr>
				<td width="177px" height="38px" style="padding: 5px 20px;">
					<div style="padding-left:20px;">
 <strong>Расчетный битрейт</strong>
					</div>
				</td>
				<td width="133px" height="38px" style="padding: 5px 20px;">
					<div style="text-align:center;">
 <input size="1" onkeyup="if (check(this.value)) calculate(); calculate_disk();" name="ZZ" class="newshgray" type="text" value="" onblur="check(this.value)" id="good_t"> Mbit/сек
					</div>
				</td>
				<td width="133px" height="38px" style="padding: 5px 20px;">
					<div style="text-align: center;">
 <input size="1" onkeyup="if (check(this.value)) calculate(); calculate_disk();" name="ZZ" class="newshgray" type="text" value="" onblur="check(this.value)" id="best_t"> Mbit/сек
					</div>
				</td>
			</tr>
			<tr>
				<td width="177px" height="39px" style="padding: 5px 20px;">
					<div style="padding-left:20px;">
 <strong>Кол-во камер:</strong>
					</div>
				</td>
				<td colspan="2" width="266px" height="39px" style="padding: 5px 20px;">
					<div style="padding-left:0px">
 <input onkeyup="if (check(this.value)) calculate(); calculate_disk();" id="count_c" size="3" name="N" value="1" maxlength="3" onblur="check(this.value)" class="newssblack" type="text" valign="center" align="right" style="width: 75px;">
					</div>
				</td>
			</tr>
			<tr>
				<td width="177px" height="42px" style="padding: 5px 20px;">
					<div style="padding-left:20px;">
 <strong>Кол-во дней:</strong>
					</div>
				</td>
				<td colspan="2" width="266px" height="42px" style="padding: 5px 20px;">
					<div style="padding-left:0px">
 <input onkeyup="if (check(this.value)) calculate(); calculate_disk(); " id="arhiv_t" size="3" name="B" value="1" maxlength="3" onblur="check(this.value)" class="newssblack" type="text" valign="middle" align="right" style="width: 75px;">
					</div>
				</td>
			</tr>
			<tr>
				<td width="177px" height="42px" style="padding: 5px 20px; ">
					<div style="padding-left:20px;">
 <strong>Использование HDD дисков:</strong>
					</div>
				</td>
				<td colspan="2" width="266px" height="42px" style="padding: 5px 20px;">
					<div style="padding-left:0px">
						<select name="hdd_tb" class="field" id="hdd_tb" align="right" onchange="if (check(this.value)) calculate(); calculate_disk();" style="margin: auto; width: 80px;">
							<option value="1">1 Тб</option>
							<option value="2">2 Тб</option>
							<option value="3">3 Тб</option>
							<option value="4">4 Тб</option>
							<option value="6">6 Тб</option>
							<option value="8">8 Тб</option>
						</select>
					</div>
				</td>
			</tr>
			</tbody>
			</table>
		</div>
		<div class="table-wrapper">
			<table style="font-size:12px; border-bottom:0; width: 100%; color:#FFFFFF; background: ##9ca09f;" bgcolor="white" cellpadding="1" cellspacing="0">
			<tbody>
			<tr>
				<td width="175px" line-height="40px" height="40px" style="padding: 5px 20px;">
					<div style=" text-align: center; padding-left: 20px; ">
 <strong>Итоговый объем дискового</strong><br>
 <strong>пространства:</strong>
					</div>
				</td>
				<td width="135px" line-height="40px" height="40px" style="padding: 5px 20px; text-align:center;">
					<div value="" onclick="calculate();">
 <strong><span id="disk_good">-</span></strong>
					</div>
				</td>
				<td width="135px" height="40px" style="padding: 5px 20px; text-align:center;">
					<div value="" onclick="calculate()">
 <b><span id="disk_best">-</span></b>
					</div>
				</td>
			</tr>
			<tr>
				<td width="175px" height="35px" line-height="35px" style="padding: 5px 20px; ">
					<div style=" text-align: center; padding-left: 20px; ">
 <strong>Минимальное количество<br>
						 HDD (шт.):</strong>
					</div>
				</td>
				<td width="135px" align="right" line-height="35px" height="35px" style="padding: 5px 20px; text-align:center;">
					<div value="" onclick="calculate_disk();">
 <b><span id="disk_good_count">-</span></b>
					</div>
				</td>
				<td width="135px" line-height="35px" height="35px" style="text-align:center;">
					<div value="" onclick="calculate_disk();">
 <b><span id="disk_best_count">-</span></b>
					</div>
				</td>
			</tr>
			</tbody>
			</table>
		</div>
	</div>
</form>