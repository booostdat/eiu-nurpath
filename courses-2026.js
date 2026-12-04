  const STORAGE_KEY = 'eiu_nurpath_2026_v6';
  const SESSION_KEY = 'eiu_nurpath_2026_session';
  const THEME_KEY = 'eiu_nurpath_theme';
  const EIU_EMAIL_RE = /^[a-zA-Z0-9._%+-]+@eiu\.edu\.vn$/i;

  const DEFAULT_SEMESTERS_16 = [
    {id:1,y:1,yearLabel:'Năm 1',label:'HK 1.1',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:2,y:1,yearLabel:'Năm 1',label:'HK 1.2',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:3,y:1,yearLabel:'Năm 1',label:'HK 1.3',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:4,y:1,yearLabel:'Năm 1',label:'HK HÈ N1',weeks:'8+2w • GDQP',max:10,isSummer:true,isCustom:false,breakAfter:true},
    {id:5,y:2,yearLabel:'Năm 2',label:'HK 2.1',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:6,y:2,yearLabel:'Năm 2',label:'HK 2.2',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:7,y:2,yearLabel:'Năm 2',label:'HK 2.3',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:8,y:2,yearLabel:'Năm 2',label:'HK HÈ N2',weeks:'8+2w',max:10,isSummer:true,isCustom:false,breakAfter:true},
    {id:9,y:3,yearLabel:'Năm 3',label:'HK 3.1',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:10,y:3,yearLabel:'Năm 3',label:'HK 3.2',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:11,y:3,yearLabel:'Năm 3',label:'HK 3.3',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:12,y:3,yearLabel:'Năm 3',label:'HK HÈ N3',weeks:'8+2w',max:10,isSummer:true,isCustom:false,breakAfter:true},
    {id:13,y:4,yearLabel:'Năm 4',label:'HK 4.1',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:14,y:4,yearLabel:'Năm 4',label:'HK 4.2',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:15,y:4,yearLabel:'Năm 4',label:'HK 4.3',weeks:'10+2w',max:18,isSummer:false,isCustom:false},
    {id:16,y:4,yearLabel:'Năm 4',label:'HK HÈ N4',weeks:'8+2w',max:10,isSummer:true,isCustom:false}
  ];

  const BLOCK_META = {
    DC:{label:'Giáo dục đại cương',short:'Đại cương',target:52,color:'var(--sky)',cls:'b-sky'},
    CSN:{label:'Cơ sở ngành',short:'Cơ sở ngành',target:48,color:'var(--teal)',cls:'b-teal'},
    NGANH:{label:'Kiến thức ngành',short:'Ngành',target:64,color:'var(--sky)',cls:'b-sky'},
    CN:{label:'Chuyên ngành & bổ trợ',short:'Chuyên ngành',target:16,color:'var(--indigo)',cls:'b-indigo'},
    TN:{label:'Khóa luận tốt nghiệp',short:'Khóa luận',target:6,color:'var(--emerald)',cls:'b-teal'},
    COND:{label:'Điều kiện GDTC/GDQP',short:'Điều kiện',target:0,color:'var(--muted)',cls:'b-slate'}
  };

  const C = (code,name,credits,lt,th,slot,block,opts={}) => ({
    code,name,credits,lt,th,slot,block,
    prereq:opts.tq||[], coreq:opts.sh||[], prevStudy:opts.ht||[], equiv:opts.td||[],
    ielts:opts.ielts||'', electiveGroup:opts.eg||'', status:'passed'
  });

  const DEFAULT_COURSES = [
    C('POLS 133','Triết học Mác – Lênin',4,4,0,1,'DC'),
    C('LAWS 122','Lý luận nhà nước và pháp luật',4,4,0,1,'DC'),
    C('BIO 110','Sinh học tế bào',4,3,1,1,'DC'),
    C('BSC 107','Giải phẫu',4,3,1,1,'CSN'),
    C('PED 1','Giáo dục thể chất 1',0,0,0,1,'COND'),
    C('POLS 134','Kinh tế chính trị Mác – Lênin',3,3,0,2,'DC'),
    C('BSC 108','Sinh lý',4,3,1,2,'CSN',{tq:['BSC 107']}),
    C('BSC 110','Vi sinh vật',3,2,1,2,'CSN',{tq:['BSC 107','BIO 110']}),
    C('PED 2','Giáo dục thể chất 2',0,0,0,2,'COND'),
    C('INFO 106','Công nghệ số',4,4,0,2,'DC',{eg:'ELEC-DIG'}),
    C('UNIV 111','Phát triển bền vững',4,4,0,2,'DC',{ielts:'IELTS 5.5/ Level 5',eg:'ELEC-UNI'}),
    C('NUR 101','Thăm khám thể chất',2,1,1,3,'NGANH',{tq:['BSC 108'],ielts:'IELTS 5.5/ Level 5'}),
    C('NUR 206','Nền tảng Điều dưỡng và Điều dưỡng cơ sở I',4,3,1,3,'NGANH',{sh:['NUR 101'],ielts:'IELTS 5.5/ Level 5'}),
    C('BSC 202','Hóa sinh',3,2,1,3,'CSN',{tq:['BSC 108']}),
    C('BSC 304','Sức khỏe - Nâng cao sức khỏe - Hành vi con người',2,2,0,3,'CSN'),
    C('POLS 135','Chủ nghĩa xã hội khoa học',3,3,0,3,'DC'),
    C('CHEM 100','Hóa đại cương',4,3,1,3,'DC',{eg:'ELEC-NAT'}),
    C('MET 100','Giáo dục Quốc phòng và An ninh',0,0,0,4,'COND'),
    C('BSC 109','Ký sinh trùng',3,2,1,5,'CSN',{tq:['BSC 107']}),
    C('BSC 204','Sinh lý bệnh - Miễn dịch',4,3,1,5,'CSN',{tq:['BSC 108']}),
    C('BSC 203','Dược lý',4,3,1,5,'CSN',{tq:['BSC 202','BSC 110']}),
    C('NUR 207','Nền tảng Điều dưỡng và Điều dưỡng cơ sở II',4,2,2,5,'NGANH',{tq:['NUR 206'],sh:['BSC 203'],ielts:'IELTS 5.5/ Level 5'}),
    C('POLS 132','Tư tưởng Hồ Chí Minh',3,3,0,5,'DC'),
    C('COMS 101','Kỹ năng giao tiếp',4,4,0,6,'DC'),
    C('INFO 102','Thông tin y tế',3,2,1,6,'CSN'),
    C('BSC 112','Giáo dục sức khỏe trong thực hành điều dưỡng',3,2,1,6,'CSN'),
    C('NUR 209','Kiểm soát nhiễm khuẩn trong thực hành điều dưỡng',3,2,1,6,'NGANH',{tq:['NUR 207'],ielts:'IELTS 5.5/ Level 5'}),
    C('POLS 136','Lịch sử Đảng Cộng sản Việt Nam',3,3,0,6,'DC'),
    C('BSC 303','Dịch tễ học',2,2,0,6,'CSN'),
    C('STAT 101','Xác suất thống kê I',4,4,0,7,'DC'),
    C('NUR 320','Thực hành bệnh viện điều dưỡng cơ sở',3,0,3,7,'NGANH',{tq:['NUR 209'],ielts:'IELTS 6.0'}),
    C('BSC 316','Dinh dưỡng tiết chế',3,2,1,7,'CSN',{ielts:'IELTS 5.5/ Level 5'}),
    C('WRT 122','Viết luận tiếng Anh',4,4,0,7,'DC',{ielts:'IELTS 5.5/ Level 5',eg:'ELEC-COM'}),
    C('PSYC 154','Tâm lý học',4,4,0,7,'DC',{ielts:'IELTS 5.5/ Level 5',eg:'ELEC-SOC'}),
    C('BSC 313','Y học cổ truyền',2,2,0,9,'CSN'),
    C('RESE 411','Nghiên cứu khoa học',4,3,1,9,'CSN',{tq:['STAT 101'],ielts:'IELTS 6.0'}),
    C('PSYC 120','Tâm lý – Đạo đức điều dưỡng',4,3,1,9,'CSN'),
    C('NUR 313','Lý thuyết chăm sóc sức khỏe bệnh người lớn I',4,4,0,9,'NGANH',{tq:['BSC 316','NUR 207'],ielts:'IELTS 6.0'}),
    C('NUR 314','Lý thuyết chăm sóc sức khỏe bệnh người lớn II',4,4,0,9,'NGANH',{tq:['BSC 316','NUR 207'],sh:['NUR 313'],ielts:'IELTS 6.0'}),
    C('NUR 330','Lý thuyết chăm sóc sức khỏe trẻ em',3,3,0,10,'NGANH',{tq:['NUR 313','NUR 314'],ielts:'IELTS 6.0',td:['SNG 422']}),
    C('NUR 350','Chăm sóc sức khỏe người cao tuổi',2,2,0,10,'NGANH',{tq:['NUR 313','NUR 314'],ielts:'IELTS 6.0',td:['SNG 307']}),
    C('NUR 323','Thực hành chăm sóc sức khỏe bệnh người lớn I',4,0,4,10,'NGANH',{tq:['NUR 313','NUR 314','NUR 320'],ielts:'IELTS 6.0'}),
    C('NUR 324','Thực hành chăm sóc sức khỏe bệnh người lớn II',4,0,4,10,'NGANH',{tq:['NUR 313','NUR 314','NUR 320'],ielts:'IELTS 6.0'}),
    C('NUR 331','Thực hành chăm sóc sức khỏe trẻ em',4,0,4,11,'NGANH',{tq:['NUR 330'],ielts:'IELTS 6.0',td:['SNG 431']}),
    C('NUR 340','Lý thuyết chăm sóc sức khỏe điều dưỡng bà mẹ và trẻ',3,3,0,11,'NGANH',{tq:['NUR 313','NUR 314'],ielts:'IELTS 6.0',td:['SNG 420']}),
    C('NUR 380','Lý thuyết chăm sóc sức khỏe tâm thần',2,2,0,11,'NGANH',{tq:['PSYC 120','NUR 324'],ielts:'IELTS 6.0',td:['SNG 405']}),
    C('NUR 410','Chăm sóc điều dưỡng hồi sức cấp cứu',5,2,3,11,'NGANH',{tq:['NUR 324'],ielts:'IELTS 6.0',td:['SNG 416']}),
    C('NUR 341','Thực hành chăm sóc sức khỏe điều dưỡng bà mẹ và trẻ',4,0,4,13,'NGANH',{tq:['NUR 340'],ielts:'IELTS 6.0',td:['SNG 421']}),
    C('NUR 381','Thực hành chăm sóc sức khỏe tâm thần',3,0,3,13,'NGANH',{tq:['NUR 380'],ielts:'IELTS 6.0',td:['SNG 433']}),
    C('NUR 431','Chăm sóc điều dưỡng tích cực trẻ em nâng cao',4,2,2,13,'CN',{tq:['NUR 331'],ielts:'IELTS 6.0',td:['SNG 435'],eg:'ELEC-NUR1'}),
    C('NUR 400','Lãnh đạo và Quản lý điều dưỡng',2,2,0,14,'NGANH',{tq:['NUR 320'],ielts:'IELTS 6.0'}),
    C('NUR 415','Chăm sóc sức khỏe cộng đồng',4,2,2,14,'NGANH',{tq:['NUR 381'],ielts:'IELTS 6.0',td:['SNG 434']}),
    C('NUR 420','Điều dưỡng phòng mổ',4,2,2,14,'CN',{tq:['NUR 324'],ielts:'IELTS 6.0',td:['SNG 437'],eg:'ELEC-NUR2'}),
    C('NUR 425','Điều dưỡng gia đình',4,2,2,14,'CN',{tq:['NUR 410'],ielts:'IELTS 6.0',eg:'ELEC-NUR3'}),
    C('NUR 479','Thực tập tốt nghiệp',4,0,4,15,'CN',{tq:['NUR 410','NUR 400','NUR 415','NUR 381'],ielts:'IELTS 6.0',td:['SNG 439']}),
    C('NUR 480','Khóa luận',6,0,6,15,'TN',{tq:['NUR 410','NUR 415','NUR 381','RESE 411'],ielts:'IELTS 6.0'})
  ];

  const O = (code,name,credits,lt,th,opts={}) => ({code,name,credits,lt,th,prereq:opts.tq||[],equiv:opts.td||[],ielts:opts.ielts||''});
  const ELECTIVE_GROUPS = [
    {id:'ELEC-DIG',title:'Công nghệ số (≥4 TC)',block:'DC',options:[
      O('INFO 101','Truyền thông, thông tin và xã hội',4,4,0),
      O('INFO 106','Công nghệ số',4,4,0),
      O('DSCI 130','Quyền riêng tư dữ liệu và công nghệ',4,3,1)
    ]},
    {id:'ELEC-UNI',title:'Chủ đề nghiên cứu mở rộng ĐH (≥4 TC)',block:'DC',options:[
      O('MGMT 291','Chuyên đề thời sự đương đại',4,4,0,{ielts:'IELTS 5.5/ Level 5'}),
      O('UNIV 226','Thành phố và cộng đồng thông minh',4,4,0,{ielts:'IELTS 5.5/ Level 5'}),
      O('UNIV 111','Phát triển bền vững',4,4,0,{ielts:'IELTS 5.5/ Level 5'}),
      O('UNIV 112','Toàn cầu hóa',4,4,0,{ielts:'IELTS 5.5/ Level 5'})
    ]},
    {id:'ELEC-NAT',title:'KHTN & Tư duy định lượng (≥4 TC)',block:'DC',options:[
      O('PHYS 100','Vật lý đại cương',4,3,1),
      O('CHEM 100','Hóa đại cương',4,3,1),
      O('MATH 103','Đại số tuyến tính',4,4,0),
      O('MATH 111','Giải tích I',4,4,0)
    ]},
    {id:'ELEC-COM',title:'Giao tiếp, ngôn ngữ & nghệ thuật (≥4 TC)',block:'DC',options:[
      O('WRT 122','Viết luận tiếng Anh',4,4,0,{ielts:'IELTS 5.5/ Level 5'}),
      O('WRT 187','Kỹ năng đọc và viết học thuật',4,4,0,{tq:['WRT 122'],ielts:'IELTS 5.5/ Level 5'}),
      O('PHL 255','Tư duy phản biện và sáng tạo',4,4,0,{ielts:'IELTS 5.5/ Level 5'}),
      O('MUSI 110','Lý thuyết Âm nhạc',4,4,0),
      O('MUSI 203','Âm nhạc 1',4,4,0),
      O('MUSI 204','Âm nhạc 2',4,4,0,{tq:['MUSI 203']}),
      O('MUSI 205','Âm nhạc 3',4,4,0,{tq:['MUSI 204']})
    ]},
    {id:'ELEC-SOC',title:'KHXH & Hành vi (≥4 TC)',block:'DC',options:[
      O('ANT 110','Nhân học văn hóa',4,4,0),
      O('CIVI 101','Lịch sử văn minh thế giới',4,4,0),
      O('PSYC 154','Tâm lý học',4,4,0,{ielts:'IELTS 5.5/ Level 5'}),
      O('SOC 144','Xã hội học',4,4,0,{ielts:'IELTS 5.5/ Level 5'}),
      O('BUS 101','Quản trị kinh doanh căn bản',4,4,0,{ielts:'IELTS 6.0'}),
      O('EBS 110','Kinh tế kỹ thuật',4,4,0),
      O('ECO 110','Nguyên lý kinh tế học',4,4,0),
      O('FIN 239','Tài chính cá nhân',4,4,0,{ielts:'IELTS 6.0'})
    ]},
    {id:'ELEC-NUR1',title:'Tự chọn Chuyên ngành 1 (≥4 TC)',block:'CN',options:[
      O('NUR 431','Chăm sóc điều dưỡng tích cực trẻ em nâng cao',4,2,2,{tq:['NUR 331'],ielts:'IELTS 6.0',td:['SNG 435']}),
      O('NUR 450','Chăm sóc điều dưỡng tích cực người lớn nâng cao',4,2,2,{tq:['NUR 324'],ielts:'IELTS 6.0',td:['SNG 436']})
    ]},
    {id:'ELEC-NUR2',title:'Tự chọn Chuyên ngành 2 (≥4 TC)',block:'CN',options:[
      O('NUR 420','Điều dưỡng phòng mổ',4,2,2,{tq:['NUR 324'],ielts:'IELTS 6.0',td:['SNG 437']}),
      O('NUR 421','Chăm sóc giảm nhẹ',4,2,2,{tq:['NUR 410'],ielts:'IELTS 6.0',td:['SNG 430']})
    ]},
    {id:'ELEC-NUR3',title:'Tự chọn Chuyên ngành 3 (≥4 TC)',block:'CN',options:[
      O('NUR 425','Điều dưỡng gia đình',4,2,2,{tq:['NUR 410'],ielts:'IELTS 6.0'}),
      O('NUR 455','Chăm sóc và quản lý người lớn có bệnh nhiễm',4,2,2,{tq:['NUR 324'],ielts:'IELTS 6.0'}),
      O('NUR 456','Chăm sóc sức khỏe người bệnh ung thư',4,2,2,{tq:['NUR 324'],ielts:'IELTS 6.0'})
    ]}
  ];