'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Glass';
import { Stepper } from '@/components/ui/Stepper';
import { Input, Textarea } from '@/components/ui/Field';
import { CurrencyInput, NumberInput } from '@/components/ui/NumberInput';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { StatusPill } from '@/components/ui/StatusPill';
import { levelUp, sound, toast } from '@/lib/effects';
import { formatMoney } from '@/lib/format';
import { createProductAction, launchTestAction, type ProductFields } from '@/app/(cinematic)/app/tests/actions';
import styles from './tests.module.css';

export type StartChannel = { key: string; name: string; kind: string; audience: string; accepts: string[]; feeNote: string; connectNote: string };
type Kind = 'PHYSICAL' | 'DIGITAL' | 'PILOT';

const steps = [
  { id: 'product', label: 'Your offer', description: 'What you are selling' },
  { id: 'where', label: 'Choose places', description: 'Where you will test it' },
  { id: 'goal', label: 'Set target & launch', description: 'Decide what counts' },
];

const kinds: { id: Kind; label: string; hint: string }[] = [
  { id: 'PHYSICAL', label: 'Physical item', hint: 'Something you ship or hand over' },
  { id: 'DIGITAL', label: 'Digital product', hint: 'A file or download' },
  { id: 'PILOT', label: 'Early-access pilot', hint: 'Paid access before it is finished' },
];

const currencies = ['EUR', 'USD', 'GBP', 'MKD', 'CHF', 'PLN', 'SEK'].map((c) => ({ value: c, label: c }));

type Photo = { file: File; url: string };

export function StartFlow({ channels }: { channels: StartChannel[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [name, setName] = useState('');
  const [pitch, setPitch] = useState('');
  const [description, setDescription] = useState('');
  const [audience, setAudience] = useState('');
  const [category, setCategory] = useState('');
  const [kind, setKind] = useState<Kind>('PHYSICAL');
  const [price, setPrice] = useState<number | null>(null);
  const [currency, setCurrency] = useState('EUR');

  const [picked, setPicked] = useState<string[]>([]);
  const [minSales, setMinSales] = useState<number | null>(5);
  const [days, setDays] = useState<number | null>(7);
  const [minViews, setMinViews] = useState<number | null>(100);
  const [hypothesis, setHypothesis] = useState('');
  const [hypothesisEdited, setHypothesisEdited] = useState(false);

  // Survives retries, so a second click never creates a second product or test.
  const launchKey = useRef('');
  const productId = useRef<string | null>(null);
  const uploaded = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    launchKey.current = crypto.randomUUID();
  }, []);
  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos]);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: false });
  }, [step]);

  const priceText = price ? formatMoney(price, currency, { cents: !Number.isInteger(price) }) : '[price]';
  const suggested = `I believe ${audience.trim() || 'people'} will pay ${priceText} for ${name.trim() || 'this offer'}.`;
  useEffect(() => {
    if (!hypothesisEdited) setHypothesis(suggested);
  }, [suggested, hypothesisEdited]);

  const fits = useMemo(() => channels.filter((c) => c.accepts.includes(kind)), [channels, kind]);
  const recommended = useMemo(() => fits.slice(0, 2), [fits]);
  const otherPlaces = useMemo(() => fits.slice(recommended.length), [fits, recommended.length]);
  useEffect(() => {
    setPicked((current) => {
      const compatible = current.filter((key) => fits.some((c) => c.key === key));
      return compatible.length ? compatible : recommended.map((c) => c.key);
    });
  }, [fits, recommended]);

  function addPhotos(list: FileList | null) {
    if (!list) return;
    const next: Photo[] = [];
    for (const file of Array.from(list)) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
        setError(`${file.name}: use a JPEG, PNG or WebP photo.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name} is over 5 MB.`);
        continue;
      }
      next.push({ file, url: URL.createObjectURL(file) });
    }
    setPhotos((p) => [...p, ...next].slice(0, 6));
    if (fileInput.current) fileInput.current.value = '';
  }

  function validate(i: number): string | null {
    if (i === 0) {
      if (!name.trim()) return 'Give the product a name.';
      if (!pitch.trim()) return 'Add one sentence about what it does.';
      if (!price || price <= 0) return 'Set a price.';
    }
    if (i === 1 && picked.length === 0) return 'Pick at least one place to sell.';
    if (i === 2) {
      if (!minSales || minSales < 1) return 'Aim for at least 1 sale.';
      if (!days || days < 1 || days > 90) return 'A test runs from 1 to 90 days.';
      if (!hypothesis.trim()) return 'Write what you believe.';
    }
    return null;
  }

  function next() {
    const problem = validate(step);
    setError(problem);
    if (problem) return;
    sound('select');
    setStep((s) => Math.min(steps.length - 1, s + 1));
  }

  async function launch() {
    for (const i of [0, 1, 2]) {
      const problem = validate(i);
      if (problem) {
        setStep(i);
        setError(problem);
        return;
      }
    }
    setError(null);
    try {
      if (!productId.current) {
        setBusy('Saving your product…');
        const fields: ProductFields = { name, pitch, description, audience, category, kind, price: price ?? 0, currency: currency as ProductFields['currency'] };
        const res = await createProductAction(fields);
        if (!res.ok) throw new Error(res.error);
        productId.current = res.data.productId;
      }
      for (let i = uploaded.current; i < photos.length; i++) {
        setBusy(`Uploading photo ${i + 1} of ${photos.length}…`);
        const body = new FormData();
        body.append('file', photos[i].file);
        const r = await fetch(`/api/products/${productId.current}/images`, { method: 'POST', body });
        if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? 'A photo could not be uploaded.');
        uploaded.current = i + 1;
      }
      setBusy('Launching your test…');
      const res = await launchTestAction({
        launchKey: launchKey.current,
        productId: productId.current,
        channelKeys: picked,
        hypothesis,
        minSales: minSales ?? 1,
        minViews: minViews ?? 0,
        days: days ?? 7,
      });
      if (!res.ok) throw new Error(res.error);
      levelUp('Test launched', 'Your goal is locked. First feedback in 24 hours.');
      router.push(`/app/tests/${res.data.id}`);
    } catch (e) {
      setBusy(null);
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
      toast('The test did not launch yet. Fix the problem and press Launch again.', 'warning');
    }
  }

  const chosen = channels.filter((c) => picked.includes(c.key));
  const renderChannel = (c: StartChannel) => {
    const on = picked.includes(c.key);
    return (
      <button
        key={c.key}
        type="button"
        role="checkbox"
        aria-checked={on}
        className={styles.channel}
        data-channel={c.key}
        onClick={() => {
          sound('tick');
          setPicked((current) => (on ? current.filter((key) => key !== c.key) : [...current, c.key]));
        }}
      >
        <span className={styles.channelHead}>
          <span className={styles.check} aria-hidden="true">{on ? <Icon name="check" size={14} /> : null}</span>
          <span className={styles.channelName}>{c.name}</span>
        </span>
        <span className={styles.small}>{c.audience}</span>
        <span className={styles.note}>{c.connectNote}</span>
        <span className={styles.fee}>Fees: {c.feeNote}</span>
      </button>
    );
  };

  return (
    <div className={styles.flow}>
      <Stepper steps={steps} current={step} label="Start a test" />

      <Card className={styles.panel}>
        <h2 className={styles.stepTitle} tabIndex={-1} ref={headingRef}>
          {step + 1}. {steps[step].label}
        </h2>

        {step === 0 ? (
          <div className={styles.fields}>
            <p className={styles.lead}>Start with three things: a name, a one-line description and a price. Add photos or other details only if you have them.</p>
            <Input label="What are you testing?" placeholder="for example: One-week exam planner" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
            <Input label="What does it help people do?" placeholder="for example: Plan study time before exams" value={pitch} onChange={(e) => setPitch(e.target.value)} maxLength={160} required />
            <div className={styles.row2}>
              <CurrencyInput label="Price" currency={currency} value={price} onChange={setPrice} />
              <Select label="Currency" options={currencies} value={currency} onChange={setCurrency} />
            </div>
            <Select
              label="Product type"
              options={kinds.map((k) => ({ value: k.id, label: k.label }))}
              value={kind}
              onChange={(value) => setKind(value as Kind)}
            />
            <details className={styles.optionalFields}>
              <summary>Add photos and extra details <span className={styles.small}>(optional)</span></summary>
              <div className={styles.fields}>
                <Input label="Who is it for?" placeholder="for example: students before exams" value={audience} onChange={(e) => setAudience(e.target.value)} maxLength={160} />
                <Input label="Category" placeholder="for example: Books and stationery" value={category} onChange={(e) => setCategory(e.target.value)} maxLength={80} />
                <Textarea label="More detail" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={2000} />
                <div className={styles.photos}>
                  <span className="label">Product photos</span>
                  <div
                    className={styles.drop}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      addPhotos(e.dataTransfer.files);
                    }}
                  >
                    {photos.length ? (
                      <ul className={styles.thumbs}>
                        {photos.map((p, i) => (
                          <li key={p.url} className={styles.thumb}>
                            <img src={p.url} alt={`Photo ${i + 1}`} />
                            <button type="button" className={styles.remove} aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos((all) => all.filter((x) => x !== p))}>
                              <Icon name="close" size={14} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={styles.dropHint}>The first photo becomes the cover. You can also add photos later.</p>
                    )}
                    <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => addPhotos(e.target.files)} data-testid="photo-input" />
                    <Button type="button" icon="plus" onClick={() => fileInput.current?.click()} disabled={photos.length >= 6}>
                      Add photos
                    </Button>
                    <span className={styles.small}>Up to 6 photos, JPEG, PNG or WebP, 5 MB each.</span>
                  </div>
                </div>
              </div>
            </details>
          </div>
        ) : null}

        {step === 1 ? (
          <>
            <p className={styles.lead}>
              We selected two suitable places to start. Remove one, choose different places or add more. We prepare the text; you post it after launch.
            </p>
            <div className={styles.recommendedPlaces}>
              <span className={styles.small}>{picked.length} selected</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                icon={recommended.every((c) => picked.includes(c.key)) ? 'check' : 'plus'}
                disabled={!recommended.length || recommended.every((c) => picked.includes(c.key))}
                onClick={() => setPicked(recommended.map((c) => c.key))}
              >
                {recommended.every((c) => picked.includes(c.key)) ? 'Suggested places selected' : 'Use suggested places'}
              </Button>
            </div>
            <div className={styles.channelGrid} role="group" aria-label="Suggested places">{recommended.map(renderChannel)}</div>
            {otherPlaces.length ? (
              <details className={styles.optionalFields}>
                <summary>More places <span className={styles.small}>({otherPlaces.length})</span></summary>
                <div className={styles.channelGrid} role="group" aria-label="More places">{otherPlaces.map(renderChannel)}</div>
              </details>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <div className={styles.goal}>
            <p className={styles.lead}>Choose what would convince you this idea is worth continuing. You can start with 5 sales from 100 views in 7 days.</p>
            <Textarea
              label="What do you believe?"
              hint="We filled in a starting sentence. Edit it if you want to be more specific."
              value={hypothesis}
              onChange={(e) => {
                setHypothesisEdited(true);
                setHypothesis(e.target.value);
              }}
              rows={2}
              maxLength={400}
            />
            <div className={styles.row3}>
              <NumberInput label="Sales target" value={minSales} onChange={setMinSales} min={1} max={10000} suffix="sales" />
              <NumberInput label="Test duration" value={days} onChange={setDays} min={1} max={90} suffix="days" />
              <NumberInput label="Minimum total views" value={minViews} onChange={setMinViews} min={0} max={10000000} suffix="views" hint="Add the views shown by your selected marketplaces. Use 0 for no minimum." />
            </div>
            <p className={styles.ruleLine}>
              <Icon name="lock" size={16} />
              <span>
                Your pass rule: at least <strong>{minSales ?? '?'} sales</strong>
                {minViews ? ` from ${minViews} total views` : ''} in <strong>{days ?? '?'} days</strong>. Launch locks this rule. Sales count; likes do not.
              </span>
            </p>
            <p className={styles.small}>Views tell you whether enough people saw the offer. Sales tell you whether someone was willing to pay.</p>
            <div className={styles.reviewProduct}>
              {photos[0] ? <img className={styles.cover} src={photos[0].url} alt="" /> : null}
              <div>
                <h3 className={styles.reviewName}>{name}</h3>
                <p className={styles.small}>{pitch}</p>
                <p className={styles.reviewPrice}>{priceText}</p>
              </div>
            </div>
            <div>
              <span className="label">Testing on</span>
              <ul className={styles.pills}>
                {chosen.map((c) => <li key={c.key}><StatusPill tone="info">{c.name}</StatusPill></li>)}
              </ul>
            </div>
            <p className={styles.small}>After launch, post the listing kit yourself. Then record marketplace views and sales on your test page.</p>
            <ol className={styles.launchSteps} aria-label="What happens after launch">
              <li><span>1</span><div><strong>Post your listing</strong><p>Copy the listing kit and post it on each selected place.</p></div></li>
              <li><span>2</span><div><strong>Track responses</strong><p>Record views and sales as people respond.</p></div></li>
              <li><span>3</span><div><strong>Check your target</strong><p>See your first results after 24 hours.</p></div></li>
            </ol>
          </div>
        ) : null}

        {error ? (
          <p className={styles.error} role="alert">
            <Icon name="alert" size={16} /> {error}
          </p>
        ) : null}
        {busy ? (
          <p className={styles.small} role="status">
            {busy}
          </p>
        ) : null}

        <div className={styles.nav}>
          {step > 0 ? (
            <Button type="button" variant="ghost" icon="arrow-left" onClick={() => setStep((s) => s - 1)} disabled={Boolean(busy)}>
              Back
            </Button>
          ) : (
            <span />
          )}
          {step < steps.length - 1 ? (
            <Button type="button" variant="primary" iconRight="arrow-right" onClick={next}>
              Next
            </Button>
          ) : (
            <Button type="button" variant="primary" size="lg" icon="flag" loading={Boolean(busy)} onClick={launch}>
              Launch my test
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
