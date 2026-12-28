export default function PrivacyPage() {
  return (
    <div className='mx-auto max-w-3xl space-y-5'>
      <div>
        <p className='text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300'>Legal</p>
        <h1 className='text-3xl font-semibold text-white'>Privacy notice</h1>
      </div>
      <div className='card space-y-4 p-5 text-sm leading-6 text-slate-300'>
        <p>
          Lifeline NG stores account details, emergency reports, live location pins, responder positions, and donation
          records so nearby responders can be dispatched.
        </p>
        <p>
          Location is used to place an SOS, show nearby incidents, and draw a route. Do not submit another person&apos;s
          location or medical details unless you are helping with that emergency.
        </p>
        <p>
          Donation emails are kept for receipts and operations. They are not shown on the public donation form.
        </p>
        <p>
          Lifeline NG is an MVP coordination tool. If you are in immediate danger, contact official emergency services
          as well.
        </p>
        <p>
          To ask for a data correction or deletion, contact the maintainers through the repository owner account listed
          in the security policy.
        </p>
      </div>
    </div>
  );
}
