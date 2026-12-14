// ============================================================================
// 02_thailand_geo_77.js — All 77 Real Thai Provinces, 400 Constituency Seats,
// 6 Regions, All Major River Basins, BMR Inset List & Accurate Thailand Outline
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const REGIONS = {
    NORTH: { id: 'NORTH', name: 'ภาคเหนือ', color: '#10b981' },
    NORTHEAST: { id: 'NORTHEAST', name: 'ภาคตะวันออกเฉียงเหนือ', color: '#f59e0b' },
    CENTRAL: { id: 'CENTRAL', name: 'ภาคกลางและปริมณฑล', color: '#38bdf8' },
    EAST: { id: 'EAST', name: 'ภาคตะวันออก', color: '#06b6d4' },
    WEST: { id: 'WEST', name: 'ภาคตะวันตก', color: '#a855f7' },
    SOUTH: { id: 'SOUTH', name: 'ภาคใต้', color: '#ec4899' }
  };

  // Bangkok Metropolitan Region (for mobile-friendly zoom inset on map)
  const BMR_IDS = ['BKK', 'NBI', 'PTE', 'SPK', 'NPT', 'SKN'];

  // [id, thName, region, lat, lon, seats, popK, gppB, econType, basin, isSpecial]
  // Exact 77 provinces, exact sum of seats = 400
  const PROVINCE_RAW = [
    // --- CENTRAL GEOGRAPHY & UPPER CENTRAL CORRIDOR (CENTRAL 15 prov / 93 seats; upper central entries classified as NORTH) ---
    ['BKK', 'กรุงเทพมหานคร', 'CENTRAL', 13.756, 100.502, 33, 5500, 5800, 'finance_hub', 'CHAOPHRAYA', true],
    ['NBI', 'นนทบุรี', 'CENTRAL', 13.862, 100.514, 8, 1300, 420, 'metro_service', 'CHAOPHRAYA', false],
    ['PTE', 'ปทุมธานี', 'CENTRAL', 14.021, 100.525, 8, 1210, 460, 'industry_edu', 'CHAOPHRAYA', false],
    ['SPK', 'สมุทรปราการ', 'CENTRAL', 13.599, 100.597, 8, 1360, 720, 'industry_port', 'CHAOPHRAYA', false],
    ['NPT', 'นครปฐม', 'CENTRAL', 13.820, 100.044, 6, 920, 390, 'agri_industry', 'THACHIN', false],
    ['SKN', 'สมุทรสาคร', 'CENTRAL', 13.547, 100.274, 4, 590, 430, 'seafood_industry', 'THACHIN', false],
    ['SKM', 'สมุทรสงคราม', 'CENTRAL', 13.414, 100.002, 1, 190, 32, 'agri_tourism', 'MAEKLONG', false],
    ['AYA', 'พระนครศรีอยุธยา', 'CENTRAL', 14.353, 100.569, 5, 820, 440, 'industry_heritage', 'CHAOPHRAYA', false],
    ['SRI', 'สระบุรี', 'CENTRAL', 14.529, 100.910, 4, 640, 260, 'cement_industry', 'PASAK', false],
    ['LRI', 'ลพบุรี', 'CENTRAL', 14.799, 100.653, 4, 740, 125, 'agri_defense', 'PASAK', false],
    ['SPB', 'สุพรรณบุรี', 'CENTRAL', 14.474, 100.118, 5, 830, 118, 'rice_agri', 'THACHIN', false],
    ['NSN', 'นครสวรรค์', 'NORTH', 15.705, 100.137, 6, 1030, 145, 'agri_logistics', 'CHAOPHRAYA', false],
    ['PLK', 'พิษณุโลก', 'NORTH', 16.821, 100.266, 5, 850, 115, 'regional_hub', 'NAN', false],
    ['PNB', 'เพชรบูรณ์', 'NORTH', 16.419, 101.155, 6, 975, 98, 'agri_tourism', 'PASAK', false],
    ['KPT', 'กำแพงเพชร', 'NORTH', 16.483, 99.522, 4, 710, 130, 'agri_energy', 'PING', false],
    ['PCT', 'พิจิตร', 'NORTH', 16.443, 100.349, 3, 525, 62, 'rice_agri', 'NAN', false],
    ['STI', 'สุโขทัย', 'NORTH', 17.007, 99.826, 4, 580, 65, 'agri_heritage', 'YOM', false],
    ['ATG', 'อ่างทอง', 'CENTRAL', 14.589, 100.455, 2, 272, 34, 'rice_agri', 'CHAOPHRAYA', false],
    ['SBR', 'สิงห์บุรี', 'CENTRAL', 14.893, 100.397, 1, 202, 28, 'rice_agri', 'CHAOPHRAYA', false],
    ['CNT', 'ชัยนาท', 'CENTRAL', 15.185, 100.125, 2, 318, 38, 'rice_water', 'CHAOPHRAYA', false],
    ['UTI', 'อุทัยธานี', 'NORTH', 15.383, 100.024, 2, 322, 35, 'agri_forest', 'SAKAEKRANG', false],
    ['NYK', 'นครนายก', 'CENTRAL', 14.207, 101.213, 2, 260, 33, 'agri_tourism', 'BANGPAKONG', false],

    // --- UPPER NORTH (totals in NORTH region across blocks: 17 provinces, 70 seats) ---
    ['CMI', 'เชียงใหม่', 'NORTH', 18.788, 98.985, 10, 1790, 275, 'tourism_tech', 'PING', false],
    ['CRI', 'เชียงราย', 'NORTH', 19.910, 99.841, 7, 1300, 128, 'border_tourism', 'KOK_MEKONG', false],
    ['LPG', 'ลำปาง', 'NORTH', 18.289, 99.491, 4, 720, 82, 'energy_ceramic', 'WANG', false],
    ['LPN', 'ลำพูน', 'NORTH', 18.574, 99.009, 2, 398, 92, 'electronics_agri', 'PING', false],
    ['PRE', 'แพร่', 'NORTH', 18.145, 100.140, 3, 430, 38, 'agri_craft', 'YOM', false],
    ['NAN', 'น่าน', 'NORTH', 18.776, 100.773, 3, 475, 42, 'agri_tourism', 'NAN', false],
    ['PYO', 'พะเยา', 'NORTH', 19.166, 99.902, 3, 460, 44, 'agri_edu', 'ING_MEKONG', false],
    ['UTT', 'อุตรดิตถ์', 'NORTH', 17.620, 100.099, 3, 442, 46, 'fruit_agri', 'NAN', false],
    ['MSN', 'แม่ฮ่องสอน', 'NORTH', 19.302, 97.965, 2, 286, 18, 'forest_tourism', 'SALWEEN', false],

    // --- NORTHEAST / ISAN (20 provinces, 133 seats) ---
    ['NMA', 'นครราชสีมา', 'NORTHEAST', 14.979, 102.098, 16, 2630, 330, 'gateway_industry', 'MUN', false],
    ['KKN', 'ขอนแก่น', 'NORTHEAST', 16.432, 102.824, 11, 1785, 240, 'isan_hub', 'CHI', false],
    ['UBN', 'อุบลราชธานี', 'NORTHEAST', 15.228, 104.856, 11, 1870, 155, 'border_agri', 'MUN', false],
    ['UDN', 'อุดรธานี', 'NORTHEAST', 17.414, 102.787, 10, 1565, 140, 'trade_hub', 'MEKONG', false],
    ['BRM', 'บุรีรัมย์', 'NORTHEAST', 14.993, 103.103, 10, 1575, 105, 'sports_agri', 'MUN', false],
    ['SSK', 'ศรีสะเกษ', 'NORTHEAST', 15.119, 104.322, 9, 1455, 88, 'rice_fruit', 'MUN', false],
    ['SRN', 'สุรินทร์', 'NORTHEAST', 14.882, 103.494, 8, 1375, 92, 'rice_border', 'MUN', false],
    ['RET', 'ร้อยเอ็ด', 'NORTHEAST', 16.054, 103.652, 8, 1290, 90, 'rice_agri', 'CHI', false],
    ['CPM', 'ชัยภูมิ', 'NORTHEAST', 15.807, 102.032, 7, 1118, 78, 'agri_wind', 'CHI', false],
    ['SNK', 'สกลนคร', 'NORTHEAST', 17.155, 104.135, 7, 1145, 74, 'agri_edu', 'SONGKHRAM', false],
    ['MKM', 'มหาสารคาม', 'NORTHEAST', 16.185, 103.301, 6, 945, 70, 'edu_agri', 'CHI', false],
    ['KSN', 'กาฬสินธุ์', 'NORTHEAST', 16.431, 103.506, 6, 970, 68, 'agri_water', 'CHI', false],
    ['LEI', 'เลย', 'NORTHEAST', 17.486, 101.722, 4, 638, 62, 'agri_tourism', 'MEKONG', false],
    ['NPM', 'นครพนม', 'NORTHEAST', 17.392, 104.769, 4, 716, 52, 'border_logistics', 'MEKONG', false],
    ['YST', 'ยโสธร', 'NORTHEAST', 15.792, 104.145, 3, 532, 36, 'organic_rice', 'CHI', false],
    ['NKI', 'หนองคาย', 'NORTHEAST', 17.878, 102.742, 3, 516, 48, 'rail_border', 'MEKONG', false],
    ['NBP', 'หนองบัวลำภู', 'NORTHEAST', 17.222, 102.426, 3, 508, 34, 'agri_sugarcane', 'CHI', false],
    ['BKN', 'บึงกาฬ', 'NORTHEAST', 18.361, 103.646, 3, 422, 32, 'rubber_border', 'MEKONG', false],
    ['MDH', 'มุกดาหาร', 'NORTHEAST', 16.542, 104.721, 2, 351, 31, 'border_trade', 'MEKONG', false],
    ['ACR', 'อำนาจเจริญ', 'NORTHEAST', 15.866, 104.626, 2, 375, 24, 'rice_agri', 'MUN', false],

    // --- EAST (7 provinces, 29 seats) ---
    ['CBI', 'ชลบุรี', 'EAST', 13.361, 100.985, 10, 1610, 1180, 'eec_port_tourism', 'EAST_COAST', false],
    ['RYG', 'ระยอง', 'EAST', 12.681, 101.282, 5, 760, 1050, 'eec_petro_ev', 'EAST_COAST', false],
    ['CCO', 'ฉะเชิงเทรา', 'EAST', 13.690, 101.078, 4, 725, 370, 'eec_industry', 'BANGPAKONG', false],
    ['CTI', 'จันทบุรี', 'EAST', 12.611, 102.104, 3, 536, 145, 'fruit_gems', 'EAST_COAST', false],
    ['PRI', 'ปราจีนบุรี', 'EAST', 14.051, 101.372, 3, 496, 340, 'industry_agri', 'BANGPAKONG', false],
    ['SKW', 'สระแก้ว', 'EAST', 13.824, 102.065, 3, 562, 52, 'border_agri', 'BANGPAKONG', false],
    ['TRT', 'ตราด', 'EAST', 12.243, 102.517, 1, 228, 48, 'island_fruit', 'EAST_COAST', false],

    // --- WEST (4 WEST-region provinces, 16 seats + TAK [NORTH]) ---
    ['KRI', 'กาญจนบุรี', 'WEST', 14.022, 99.533, 5, 895, 122, 'agri_tourism', 'MAEKLONG', false],
    ['RBR', 'ราชบุรี', 'WEST', 13.528, 99.813, 5, 868, 210, 'energy_agri', 'MAEKLONG', false],
    ['TAK', 'ตาก', 'NORTH', 16.884, 99.126, 3, 684, 65, 'border_sez', 'PING', false],
    ['PBI', 'เพชรบุรี', 'WEST', 13.112, 99.939, 3, 482, 82, 'tourism_agri', 'PHETCHABURI', false],
    ['PKN', 'ประจวบคีรีขันธ์', 'WEST', 11.812, 99.797, 3, 553, 105, 'tourism_steel', 'WEST_COAST', false],

    // --- SOUTH (14 provinces, 59 seats) ---
    ['NRT', 'นครศรีธรรมราช', 'SOUTH', 8.431, 99.963, 9, 1545, 195, 'agri_port', 'SOUTH_EAST', false],
    ['SKA', 'สงขลา', 'SOUTH', 7.190, 100.595, 9, 1432, 265, 'south_hub_border', 'SONGKHLA', false],
    ['SNI', 'สุราษฎร์ธานี', 'SOUTH', 9.138, 99.322, 7, 1075, 225, 'tourism_palm', 'TAPI', false],
    ['PTN', 'ปัตตานี', 'SOUTH', 6.869, 101.250, 5, 732, 66, 'fishery_border', 'PATTANI', false],
    ['NWT', 'นราธิวาส', 'SOUTH', 6.425, 101.825, 5, 814, 54, 'rubber_border', 'KOLOK', false],
    ['TRG', 'ตรัง', 'SOUTH', 7.556, 99.611, 4, 639, 76, 'rubber_tourism', 'TRANG', false],
    ['YLA', 'ยะลา', 'SOUTH', 6.541, 101.280, 3, 545, 56, 'fruit_border', 'PATTANI', false],
    ['PLG', 'พัทลุง', 'SOUTH', 7.617, 100.074, 3, 522, 46, 'agri_tourism', 'SONGKHLA', false],
    ['CPN', 'ชุมพร', 'SOUTH', 10.493, 99.180, 3, 509, 130, 'fruit_landbridge', 'SOUTH_EAST', false],
    ['KBI', 'กระบี่', 'SOUTH', 8.086, 98.906, 3, 480, 105, 'tourism_palm', 'ANDAMAN', false],
    ['PKT', 'ภูเก็ต', 'SOUTH', 7.880, 98.392, 3, 418, 255, 'global_tourism', 'ANDAMAN', false],
    ['PNA', 'พังงา', 'SOUTH', 8.450, 98.526, 2, 268, 72, 'tourism_palm', 'ANDAMAN', false],
    ['STN', 'สตูล', 'SOUTH', 6.624, 100.067, 2, 325, 38, 'fishery_tourism', 'ANDAMAN', false],
    ['RNG', 'ระนอง', 'SOUTH', 9.966, 98.635, 1, 194, 34, 'port_landbridge', 'ANDAMAN', false]
  ];

  const PROVINCE_CATALOG = PROVINCE_RAW.map((r) => ({
    id: r[0],
    name: r[1],
    region: r[2],
    lat: r[3],
    lon: r[4],
    seats: r[5],
    popK: r[6],
    gppB: r[7],
    econType: r[8],
    basin: r[9],
    isSpecial: r[10]
  }));

  // Refined Thailand geographic outline [lon, lat] — cleanly encloses Bueng Kan (103.65, 18.36) & Narathiwat (101.83, 6.43)
  const THAILAND_OUTLINE_GEO = [
    [99.85, 20.46], [100.55, 20.30], [100.62, 19.65], [101.35, 19.45],
    [101.10, 18.30], [101.40, 17.65], [102.20, 18.18], [103.25, 18.55],
    [103.95, 18.50], [104.35, 18.15], [104.88, 17.42], [104.85, 16.50],
    [105.62, 15.65], [105.65, 14.35], [104.30, 14.32], [103.05, 14.42],
    [102.52, 13.70], [102.45, 12.75], [102.92, 11.65], [102.35, 12.15],
    [101.85, 12.50], [101.05, 12.60], [100.88, 13.35], [100.50, 13.48],
    [100.00, 13.35], [100.05, 12.55], [99.82, 11.75], [99.50, 10.95],
    [99.28, 10.45], [99.38, 9.25], [99.92, 9.15], [100.22, 8.30],
    [100.68, 7.25], [101.42, 6.88], [102.18, 6.32], [101.95, 5.75],
    [101.10, 5.62], [100.75, 6.32], [100.15, 6.45], [99.65, 6.95],
    [99.10, 7.65], [98.60, 8.15], [98.25, 8.95], [98.55, 9.95],
    [98.95, 10.65], [99.15, 11.55], [99.25, 12.75], [98.35, 14.95],
    [98.75, 15.95], [98.48, 16.80], [97.85, 17.85], [97.45, 18.60],
    [97.95, 19.65], [98.95, 19.85], [99.45, 20.15], [99.85, 20.46]
  ];

  // Phuket island outline
  const PHUKET_OUTLINE_GEO = [
    [98.30, 8.18], [98.43, 8.05], [98.41, 7.77], [98.28, 7.82], [98.26, 8.08], [98.30, 8.18]
  ];

  TH26.REGIONS = REGIONS;
  TH26.BMR_IDS = BMR_IDS;
  TH26.PROVINCE_CATALOG = PROVINCE_CATALOG;
  TH26.THAILAND_OUTLINE_GEO = THAILAND_OUTLINE_GEO;
  TH26.PHUKET_OUTLINE_GEO = PHUKET_OUTLINE_GEO;
})(typeof window !== 'undefined' ? window : globalThis);
