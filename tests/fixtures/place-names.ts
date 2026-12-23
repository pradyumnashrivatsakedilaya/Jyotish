/** Names people type, and the town each should find. Compiled by hand, independently of the place data. */

/** Spelling → town, for names with several common spellings. */
export const SPELLINGS: Record<string, string> = {
  Thirthahalli: 'Thirthahalli', Tirthahalli: 'Thirthahalli', Moodbidri: 'Moodabidri', Moodabidri: 'Moodabidri', Sagara: 'Sagara',
  Shivamogga: 'Shivamogga', Shimoga: 'Shivamogga', Tumakuru: 'Tumakuru', Tumkur: 'Tumakuru', Chikmagalur: 'Chikkamagaluru',
  Chikkamagalur: 'Chikkamagaluru', Chickmagalur: 'Chikkamagaluru', Kundapur: 'Kundapura', Kundapura: 'Kundapura', Puttur: 'Puttur',
  Sullia: 'Sullia', Sulya: 'Sullia', Karkal: 'Karkala', Karkala: 'Karkala', Honavar: 'Honnavar', Honnavara: 'Honnavar',
  Sakleshpura: 'Sakleshpur', Sakaleshpura: 'Sakleshpur', Hospet: 'Hosapete', Hosapete: 'Hosapete', Bijapur: 'Vijayapura',
  Vijayapura: 'Vijayapura', Gulbarga: 'Kalaburagi', Kalaburgi: 'Kalaburagi', Bellary: 'Ballari', Ballari: 'Ballari',
  Davangere: 'Davanagere', Davanagere: 'Davanagere', Mangalore: 'Mangaluru', Mangaluru: 'Mangaluru', Bangalore: 'Bengaluru',
  Bengaluru: 'Bengaluru', Mysore: 'Mysuru', Mysuru: 'Mysuru', Hubli: 'Hubballi', Hubballi: 'Hubballi', Dharwar: 'Dharwad',
  Dharwad: 'Dharwad', Belgaum: 'Belagavi', Belagavi: 'Belagavi', Raichuru: 'Raichur', Bidar: 'Bidar', Koppala: 'Koppal',
  Gadaga: 'Gadag', Haveri: 'Haveri', Udupi: 'Udupi', Udipi: 'Udupi', Kasaragod: 'Kasaragod', Kasargod: 'Kasaragod',
  Trivandrum: 'Thiruvananthapuram', Thiruvananthapuram: 'Thiruvananthapuram', Cochin: 'Kochi', Kochi: 'Kochi', Madras: 'Chennai',
  Chennai: 'Chennai', Tanjore: 'Thanjavur', Trichy: 'Tiruchirappalli', Poona: 'Pune', Pune: 'Pune', Kolhapur: 'Kolhapur',
  Sholapur: 'Solapur', Vizag: 'Visakhapatnam', Tirupathi: 'Tirupati', Hassana: 'Hassan', Mandya: 'Mandya', Kolara: 'Kolar',
  Chitradurga: 'Chitradurga', Bhadravathi: 'Bhadravati', Sirsi: 'Sirsi', Shirsi: 'Sirsi', Karwar: 'Karwar', Karawara: 'Karwar',
  Madikeri: 'Madikeri', Mercara: 'Madikeri', Gowribidanur: 'Gauribidanur', Bombay: 'Mumbai', Calcutta: 'Kolkata',
  Pondicherry: 'Puducherry', Calicut: 'Kozhikode', Ooty: 'Ooty', Baroda: 'Vadodara', Allahabad: 'Prayagraj', Banaras: 'Varanasi',
};

/** District → its taluk towns and other well-known places in Karnataka. */
export const KARNATAKA: Record<string, string> = {
  Bagalkote: 'Bagalkote, Badami, Bilagi, Hunagunda, Jamakhandi, Mudhol, Guledagudda, Ilkal, Rabakavi, Banahatti, Terdal',
  Ballari: 'Ballari, Kampli, Kurugodu, Sandur, Siruguppa',
  Vijayanagara: 'Hosapete, Hagaribommanahalli, Harapanahalli, Hadagali, Kudligi, Kotturu',
  Belagavi: 'Belagavi, Athani, Bailahongala, Chikkodi, Gokak, Hukkeri, Khanapur, Kittur, Mudalagi, Nippani, Raibag, Ramdurg, Savadatti, Kagwad, Yaragatti',
  'Bengaluru Rural': 'Devanahalli, Doddaballapura, Hosakote, Nelamangala',
  'Bengaluru Urban': 'Bengaluru, Anekal, Yelahanka',
  Bidar: 'Bidar, Aurad, Basavakalyan, Bhalki, Homnabad, Chitguppa, Kamalnagar',
  Chamarajanagara: 'Chamarajanagara, Gundlupet, Kollegala, Yelandur, Hanur',
  Chikkaballapura: 'Chikkaballapura, Bagepalli, Chintamani, Gauribidanur, Gudibanda, Sidlaghatta',
  Chikkamagaluru: 'Chikkamagaluru, Kadur, Koppa, Mudigere, Narasimharajapura, Sringeri, Tarikere, Ajjampura, Kalasa, Horanadu',
  Chitradurga: 'Chitradurga, Challakere, Hiriyur, Holalkere, Hosadurga, Molakalmuru',
  'Dakshina Kannada': 'Mangaluru, Bantwal, Belthangady, Puttur, Sullia, Moodabidri, Kadaba, Mulki, Ullal, Dharmasthala, Subrahmanya',
  Davanagere: 'Davanagere, Channagiri, Harihara, Honnali, Jagalur, Nyamathi',
  Dharwad: 'Dharwad, Hubballi, Kalghatgi, Kundgol, Navalgund, Alnavar, Annigeri',
  Gadag: 'Gadag, Mundargi, Nargund, Ron, Shirahatti, Gajendragad, Lakshmeshwar',
  Hassan: 'Hassan, Alur, Arkalgud, Arsikere, Belur, Channarayapatna, Holenarasipura, Sakleshpur, Shravanabelagola, Halebidu',
  Haveri: 'Haveri, Byadagi, Hanagal, Hirekerur, Ranebennur, Savanur, Shiggaon, Rattihalli',
  Kalaburagi: 'Kalaburagi, Afzalpur, Aland, Chincholi, Chittapur, Jevargi, Sedam, Kamalapur, Shahabad, Kalagi, Yadrami',
  Kodagu: 'Madikeri, Somwarpet, Virajpet, Ponnampet, Kushalanagar',
  Kolar: 'Kolar, Bangarapet, Malur, Mulbagal, Srinivaspur, Robertsonpet',
  Koppal: 'Koppal, Gangavathi, Kushtagi, Yelburga, Kanakagiri, Karatagi, Kukanoor',
  Mandya: 'Mandya, Krishnarajpet, Maddur, Malavalli, Nagamangala, Pandavapura, Srirangapatna, Melukote',
  Mysuru: 'Mysuru, Heggadadevanakote, Hunsur, Krishnarajanagara, Nanjangud, Piriyapatna, Tirumakudal Narasipura, Saragur, Saligrama',
  Raichur: 'Raichur, Devadurga, Lingsugur, Manvi, Sindhanur, Maski, Sirwar',
  Ramanagara: 'Ramanagara, Channapatna, Kanakapura, Magadi, Harohalli',
  Shivamogga: 'Shivamogga, Bhadravathi, Hosanagara, Sagara, Shikaripura, Soraba, Thirthahalli',
  Tumakuru: 'Tumakuru, Chikkanayakanahalli, Gubbi, Koratagere, Kunigal, Madhugiri, Pavagada, Sira, Tiptur, Turuvekere',
  Udupi: 'Udupi, Karkala, Kundapura, Byndoor, Brahmavar, Kaup, Hebri, Manipal, Kollur',
  'Uttara Kannada': 'Karwar, Ankola, Bhatkal, Haliyal, Honnavar, Joida, Kumta, Mundgod, Siddapur, Sirsi, Yellapur, Dandeli, Gokarna, Murudeshwara',
  Vijayapura: 'Vijayapura, Basavana Bagewadi, Indi, Muddebihal, Sindagi, Babaleshwar, Nidagundi, Tikota, Talikota, Devara Hippargi, Chadchan, Kolhar, Almel',
  Yadgir: 'Yadgir, Shahapur, Surapura, Gurmitkal, Hunasagi, Wadagera',
};

/** Typed in Kannada script → town. */
export const KANNADA: Record<string, string> = {
  ಬೆಂಗಳೂರು: 'Bengaluru', ಮೈಸೂರು: 'Mysuru', ಮಂಗಳೂರು: 'Mangaluru', ಹುಬ್ಬಳ್ಳಿ: 'Hubballi', ಶಿವಮೊಗ್ಗ: 'Shivamogga', ತೀರ್ಥಹಳ್ಳಿ: 'Thirthahalli',
  ಉಡುಪಿ: 'Udupi', ಪುತ್ತೂರು: 'Puttur', ಶೃಂಗೇರಿ: 'Sringeri', ಕಾಸರಗೋಡು: 'Kasaragod', ಚೆನ್ನೈ: 'Chennai', ಮುಂಬಯಿ: 'Mumbai', ಕಾಪು: 'Kaup',
  ಸಾಗರ: 'Sagara', ಬಳ್ಳಾರಿ: 'Ballari', ಧರ್ಮಸ್ಥಳ: 'Dharmasthala', ಕುಂದಾಪುರ: 'Kundapura', ಮಡಿಕೇರಿ: 'Madikeri', ರಾಯಚೂರು: 'Raichur',
};
