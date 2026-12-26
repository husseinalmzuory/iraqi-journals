// المجلات المشمولة: معرّف، الاسم العربي، الاسم الإنجليزي، الجامعة، رابط OAI-PMH
export const journals = [
  { id: 'bsj', ar: 'مجلة بغداد للعلوم', en: 'Baghdad Science Journal', uni: 'جامعة بغداد', site: 'https://bsj.uobaghdad.edu.iq/', oai: 'https://bsj.uobaghdad.edu.iq/do/oai/' },
  { id: 'ijs', ar: 'المجلة العراقية للعلوم', en: 'Iraqi Journal of Science', uni: 'جامعة بغداد', site: 'https://ijs.uobaghdad.edu.iq/index.php/eijs', oai: 'https://ijs.uobaghdad.edu.iq/index.php/eijs/oai' },
  { id: 'jeh', ar: 'مجلة التربية للعلوم الإنسانية', en: 'Journal of Education for Humanities', uni: 'جامعة الموصل', site: 'https://jeh.uomosul.edu.iq/index.php/jeh', oai: 'https://jeh.uomosul.edu.iq/index.php/jeh/ar/oai' },
  { id: 'kja', ar: 'مجلة آداب الكوفة', en: 'Kufa Journal of Arts', uni: 'جامعة الكوفة', site: 'https://journal.uokufa.edu.iq/index.php/kufa_arts', oai: 'https://journal.uokufa.edu.iq/index.php/kufa_arts/oai' },
  { id: 'bcchj', ar: 'مجلة مركز بابل للدراسات الإنسانية', en: 'Journal of Babylon Center for Humanities Studies', uni: 'جامعة بابل', site: 'https://bcchj.uobabylon.edu.iq/index.php/bcchj', oai: 'https://bcchj.uobabylon.edu.iq/index.php/bcchj/en/oai' },
  { id: 'jubpas', ar: 'مجلة جامعة بابل للعلوم الصرفة والتطبيقية', en: 'Journal of University of Babylon for Pure and Applied Sciences', uni: 'جامعة بابل', site: 'https://www.journalofbabylon.com/index.php/JUBPAS', oai: 'https://www.journalofbabylon.com/index.php/JUBPAS/oai' },
  { id: 'wjfh', ar: 'مجلة واسط للعلوم الإنسانية', en: 'Wasit Journal for Human Sciences', uni: 'جامعة واسط', site: 'https://wjfh.uowasit.edu.iq/index.php/wjfh', oai: 'https://wjfh.uowasit.edu.iq/index.php/wjfh/ar/oai' },
  { id: 'ijas-d', ar: 'المجلة العراقية للعلوم التطبيقية', en: 'Iraqi Journal for Applied Sciences', uni: 'جامعة ديالى', site: 'https://ijas.uodiyala.edu.iq/index.php/IJAS', oai: 'https://ijas.uodiyala.edu.iq/index.php/IJAS/oai' },
  { id: 'mjh', ar: 'مجلة المستنصرية للعلوم الإنسانية', en: 'Mustansiriyah Journal of Humanities', uni: 'الجامعة المستنصرية', site: 'https://mjh.uomustansiriyah.edu.iq/index.php/mjh', oai: 'https://mjh.uomustansiriyah.edu.iq/index.php/mjh/oai' },
  { id: 'ijms', ar: 'المجلة العراقية للعلوم الطبية', en: 'Iraqi Journal of Medical Sciences', uni: 'جامعة النهرين', site: 'https://iraqijms.net/index.php/jms', oai: 'https://iraqijms.net/index.php/jms/oai' },
  { id: 'ijas-k', ar: 'المجلة العراقية للعلوم الإدارية', en: 'Iraqi Journal for Administrative Sciences', uni: 'جامعة كربلاء', site: 'https://journals.uokerbala.edu.iq/index.php/ijas', oai: 'https://journals.uokerbala.edu.iq/index.php/ijas/oai' },
  { id: 'ijser', ar: 'مجلة العراقية للبحوث الهندسية العلمية', en: 'Al-Iraqia Journal of Scientific Engineering Research', uni: 'الجامعة العراقية', site: 'https://ijser.aliraqia.edu.iq/index.php/ijser', oai: 'https://ijser.aliraqia.edu.iq/index.php/ijser/oai' },
  // إقليم كوردستان
  { id: 'twejer', ar: 'مجلة تويژەر', en: 'Twejer', uni: 'جامعة سوران', site: 'https://journals.soran.edu.iq/index.php/Twejer/en', oai: 'https://journals.soran.edu.iq/index.php/Twejer/oai' },
  { id: 'eajse', ar: 'المجلة الأوراسية للعلوم والهندسة', en: 'Eurasian Journal of Science and Engineering', uni: 'جامعة تيشك الدولية', site: 'https://eajse.tiu.edu.iq/index.php/eajse', oai: 'https://eajse.tiu.edu.iq/index.php/eajse/oai' },
  { id: 'ijsses', ar: 'المجلة الدولية للعلوم الاجتماعية والدراسات التربوية', en: 'International Journal of Social Sciences & Educational Studies', uni: 'جامعة تيشك الدولية', site: 'https://ijsses.tiu.edu.iq/index.php/ijsses', oai: 'https://ijsses.tiu.edu.iq/index.php/ijsses/oai' },
  { id: 'ejmss', ar: 'المجلة الأوراسية للإدارة والعلوم الاجتماعية', en: 'Eurasian Journal of Management & Social Sciences', uni: 'جامعة تيشك الدولية', site: 'https://ejmss.tiu.edu.iq/index.php/ejmss', oai: 'https://ejmss.tiu.edu.iq/index.php/ejmss/oai' },
  { id: 'qalaai', ar: 'مجلة قەڵای زانست العلمية', en: 'Qalaai Zanist Scientific Journal', uni: 'الجامعة اللبنانية الفرنسية', site: 'https://journal.lfu.edu.krd/ojs/index.php/qzj', oai: 'https://journal.lfu.edu.krd/ojs/index.php/qzj/oai' },
  { id: 'zjse', ar: 'مجلة زانين للعلوم والهندسة', en: 'Zanin Journal of Science and Engineering', uni: 'جامعة دهوك', site: 'https://zjse.uod.ac/index.php/zjse', oai: 'https://zjse.uod.ac/index.php/zjse/oai' },
  { id: 'zjhs', ar: 'مجلة زانين للدراسات الإنسانية', en: 'Zanin Journal of Humanities Studies', uni: 'جامعة دهوك', site: 'https://zjhs.uod.ac/index.php/pub', oai: 'https://zjhs.uod.ac/index.php/pub/oai' },
  { id: 'yaqeen', ar: 'مجلة يقين للدراسات القانونية', en: 'Yaqeen Journal for Legal Studies', uni: 'جامعة دهوك', site: 'https://lawojs.online/index.php/law', oai: 'https://lawojs.online/index.php/law/oai' },
];
