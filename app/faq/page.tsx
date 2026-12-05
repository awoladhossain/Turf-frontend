import InfoPage from '@/components/common/InfoPage';

const QUESTIONS = [
  {
    q: 'স্লট কীভাবে বুক করব?',
    a: 'মাঠের পেজে তারিখ বেছে স্লট নিন। অ্যাকাউন্ট থাকলে বুকিং তৈরি হয়। অতিথি হলে নাম আর ফোন দিয়ে রিকোয়েস্ট পাঠান, মালিক কনফার্ম করেন।',
  },
  {
    q: 'bKash বা Nagad নম্বর কোথায়?',
    a: 'মাঠের পেজে মালিক যে নম্বর চালু রেখেছেন, সেটাই দেখায়। টাকা পাঠিয়ে TrxID বুকিংয়ের সাথে দিন।',
  },
  {
    q: 'TrxID দিলে কী হয়?',
    a: 'পেমেন্ট প্রসেসিং এ চলে যায়। মালিক টাকা মিলিয়ে মার্ক পেইড করেন। কার্ড চার্জ এই ধাপে হয় না।',
  },
  {
    q: 'কুপন কোথায় পাব?',
    a: 'অফার পেজে অ্যাডমিনের চালু কুপন দেখায়। বুকিংয়ের সময় সেই কোড দিন।',
  },
  {
    q: 'বুকিং বাতিল করলে স্লট কী হয়?',
    a: 'বাতিল হলে স্লট আবার খালি হয়। আগে পাঠানো টাকার ফেরত মাঠের সাথে মিটিয়ে নিন।',
  },
];

export default function FaqPage() {
  return (
    <InfoPage title="সাধারণ জিজ্ঞাসা">
      {QUESTIONS.map((item) => (
        <section key={item.q} className="rounded-2xl border border-slate-800 p-4">
          <h2 className="font-black text-white">{item.q}</h2>
          <p className="mt-2">{item.a}</p>
        </section>
      ))}
    </InfoPage>
  );
}
