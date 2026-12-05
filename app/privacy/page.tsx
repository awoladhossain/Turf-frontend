import InfoPage from '@/components/common/InfoPage';

export default function PrivacyPage() {
  return (
    <InfoPage title="প্রাইভেসি পলিসি">
      <p>অ্যাকাউন্ট খুলতে নাম, ইমেইল, আর ফোন রাখা হয়। পাসওয়ার্ড হ্যাশ করে রাখা হয়।</p>
      <p>
        বুকিংয়ে মাঠ, স্লট, আর আপনি যে পেমেন্ট নম্বর বা TrxID দেন সেটা মালিকের বোর্ডে দেখা যায়, যাতে
        টাকা মেলানো যায়।
      </p>
      <p>মাঠের কর্মী, বেতন, আর ছুটির তথ্য শুধু সেই মাঠের মালিক দেখতে পান।</p>
      <p>ডেটা মুছতে বা সংশোধন করতে চাইলে support@turfbook.com এ লিখুন।</p>
    </InfoPage>
  );
}
