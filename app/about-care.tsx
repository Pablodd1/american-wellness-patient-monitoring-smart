import ClinicalExplainer from './clinical-explainer';
import { Button } from '@/components/ui/button';
export default function AboutCare({
  navigate,
}: {
  navigate: (view: 'patient' | 'provider') => void;
}) {
  return (
    <main className="care-provider">
      <section className="care-site-hero">
        <p>CARE THAT CONTINUES BETWEEN VISITS</p>
        <h1>
          A clearer picture.
          <br />A more connected care team.
        </h1>
        <p>
          American Wellness brings patients, caregivers and clinicians together
          around a shared care plan, a trusted baseline and simple daily
          check-ins.
        </p>
        <div className="care-choices">
          <Button onClick={() => navigate('provider')}>
            Start the clinic demo
          </Button>
          <Button variant="outline" onClick={() => navigate('patient')}>
            Explore the patient experience
          </Button>
        </div>
        <span>Synthetic-data MVP demonstration</span>
      </section>
      <ClinicalExplainer />
      <section className="care-card">
        <h2>One care journey, three perspectives</h2>
        <div className="care-capabilities">
          <article>
            <h3>For the patient</h3>
            <p>
              A phone-friendly plan, one step at a time. Large buttons, optional
              spoken instructions and a stop control that stays within reach.
            </p>
          </article>
          <article>
            <h3>For the caregiver</h3>
            <p>
              Help with setup and check-ins. Reports identify whether the
              patient or caregiver supplied the answer.
            </p>
          </article>
          <article>
            <h3>For the care team</h3>
            <p>
              Review imported baseline evidence, assign a plan, track check-ins
              and record a disposition with its source history.
            </p>
          </article>
        </div>
      </section>
      <section className="care-card">
        <h2>From first evaluation to follow-up</h2>
        <ol className="care-story">
          <li>
            <strong>Establish the baseline.</strong> Import a synthetic
            evaluation, verify the patient, inspect measurements and approve the
            source record.
          </li>
          <li>
            <strong>Assign the plan.</strong> Confirm the demo enrollment,
            caregiver and training checklist before activation.
          </li>
          <li>
            <strong>Check in at home.</strong> Patient or caregiver reports a
            change and optionally checks camera and microphone access.
          </li>
          <li>
            <strong>Review what changed.</strong> The clinic sees reports,
            safety flags and compatible imported follow-up measurements.
          </li>
          <li>
            <strong>Keep the evidence together.</strong> Export the baseline,
            comparison and review report for a demonstration handoff.
          </li>
        </ol>
      </section>
      <section className="care-card">
        <h2>Designed around individual needs</h2>
        <p>
          The initial profiles cover ataxia, mobility limitations and cognitive
          support. Written instructions, larger text, higher contrast and
          caregiver assistance support different vision, hearing, speech and
          hand-control needs.
        </p>
      </section>
      <section className="care-card">
        <h2>What this MVP demonstrates</h2>
        <p>
          Evaluation import and validation, baseline approval, plan assignment,
          accessible check-ins, experimental local hand/face/body tracking,
          provider review and JSON report export work in the same open page.
        </p>
        <p>
          Separate verified accounts, shared server storage, EHR transfer, PDF
          extraction, clinical movement interpretation, speech analysis,
          messaging and telemedicine are not connected. Refresh clears the demo;
          export your demo records before leaving. Optional hand measurements
          come from the live camera, not synthetic fixtures.
        </p>
        <p>
          Camera and microphone previews run only after permission. Raw video
          and audio are not saved. No clinical treatment, emergency response or
          billing approval is provided by this demonstration.
        </p>
      </section>
    </main>
  );
}
