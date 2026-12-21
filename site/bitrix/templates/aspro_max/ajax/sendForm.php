<?
$arr_file = Array( 
   "name" => $_FILES['file']['name'], 
   "size" => $_FILES['file']['size'], 
   "tmp_name" => $_FILES['file']['tmp_name'], 
   "type" => $_FILES['file']['type'], 
   "old_file" => "", 
   "del" => "Y", 
   "MODULE_ID" => ""); 
   $fid = CFile::SaveFile($arr_file, "/sms/"); 
   echo "file_id: " . CFile::GetPath($fid); 
?>