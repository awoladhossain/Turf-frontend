import InfoPage from '@/components/common/InfoPage';

export default function ContactPage() {
  return (
    <InfoPage title="যোগাযোগ">
      <p>বুকিং, পেমেন্ট, বা মাঠ নিয়ে কথা বলতে এই ঠিকানায় যোগাযোগ করুন।</p>
      <p>
        ইমেইল:{' '}
        <a className="text-emerald-400" href="mailto:support@turfbook.com">
          support@turfbook.com
        </a>
      </p>
      <p>
        ফোন:{' '}
        <a className="text-emerald-400" href="tel:+8801612011970">
          +880 1612 011970
        </a>
      </p>
      <p>ঠিকানা: বনানী, ঢাকা, বাংলাদেশ</p>
    </InfoPage>
  );
}
