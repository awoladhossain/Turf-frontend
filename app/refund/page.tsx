import InfoPage from '@/components/common/InfoPage';

export default function RefundPage() {
  return (
    <InfoPage title="রিফান্ড">
      <p>অ্যাপ বুকিং বাতিল করলে স্লট খালি হয়ে যায়।</p>
      <p>
        bKash, Nagad, বা ক্যাশে আগে পাঠানো টাকা অ্যাপ নিজে ফেরত পাঠায় না। ফেরতের ব্যবস্থা মাঠের
        মালিক করেন। TrxID আর বুকিং নম্বর রেখে মালিকের সাথে কথা বলুন।
      </p>
      <p>
        মালিক পেমেন্ট রিজেক্ট করলে বুকিং আর পেইড থাকে না। টাকা আগে চলে গেলে সেটাও মাঠের সাথে মিটবে।
      </p>
      <p>লিখিত সাহায্য লাগলে support@turfbook.com এ বুকিংয়ের সময় আর TrxID দিন।</p>
    </InfoPage>
  );
}
