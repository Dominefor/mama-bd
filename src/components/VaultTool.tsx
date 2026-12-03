import {useState} from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  FileUp,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {
  decryptCertificateBytes,
  encryptCertificateBytes,
} from '../utils/certificateVault';

interface VaultToolProps {
  onExit: () => void;
}

export function VaultTool({onExit}: VaultToolProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [passphrase, setPassphrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleEncrypt = async () => {
    setError(null);
    setSuccessMsg(null);
    if (!selectedFile) {
      setError('Сначала выберите файл сертификата (PDF или изображение)');
      return;
    }
    if (passphrase.trim().length < 4) {
      setError('Придумайте код длиной хотя бы 4 символа');
      return;
    }

    setBusy(true);
    try {
      const buffer = await selectedFile.arrayBuffer();
      const rawBytes = new Uint8Array(buffer);
      const encrypted = await encryptCertificateBytes(
        rawBytes,
        selectedFile.type ||
          (selectedFile.name.toLowerCase().endsWith('.pdf')
            ? 'application/pdf'
            : 'image/jpeg'),
        selectedFile.name,
        passphrase
      );

      // Immediate self-verify round-trip before saving
      await decryptCertificateBytes(encrypted, passphrase);

      const blob = new Blob(
        [
          encrypted.buffer.slice(
            encrypted.byteOffset,
            encrypted.byteOffset + encrypted.byteLength
          ) as ArrayBuffer,
        ],
        {type: 'application/octet-stream'}
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'certificate.enc';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);

      setSuccessMsg(
        'Файл certificate.enc готов и проверен! Загрузите его в public/images/ на GitHub и удалите открытый PDF.'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Не удалось зашифровать файл'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="custom-scroll flex flex-1 flex-col overflow-y-auto px-4 pt-4 pb-6">
      <div className="flex items-center justify-between border-b border-[#C9A86A]/20 pb-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-[#C9A86A] hover:text-[#F3EDE2]"
        >
          <ArrowLeft className="h-4 w-4" />К открытке
        </button>
        <span className="text-[11px] tracking-[0.18em] text-[#C9A86A] uppercase">
          AES-256 Сейф
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <div className="rounded-2xl border border-[#C9A86A]/35 bg-[#11192A]/90 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C9A86A]/45 bg-[#C9A86A]/12 text-[#C9A86A]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif-display text-2xl font-semibold text-[#F3EDE2]">
                Шифратор сертификата
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[#F3EDE2]/75">
                Всё шифруется локально прямо на вашем устройстве — сертификат и
                код никуда не отправляются.
              </p>
            </div>
          </div>
        </div>

        {/* Step 1: Select File */}
        <label className="block cursor-pointer rounded-2xl border border-dashed border-[#C9A86A]/50 bg-[#0F1625] p-4 text-center transition hover:border-[#C9A86A]">
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setSelectedFile(f);
              setError(null);
              setSuccessMsg(null);
            }}
          />
          <FileUp className="mx-auto h-6 w-6 text-[#C9A86A]" />
          <p className="mt-2 text-sm font-medium text-[#F3EDE2]">
            {selectedFile
              ? selectedFile.name
              : '1. Выберите файл сертификата (PDF или фото)'}
          </p>
          {selectedFile && (
            <p className="mt-0.5 text-xs text-[#C9A86A]">
              {(selectedFile.size / 1024).toFixed(1)} КБ · нажмите, чтобы
              заменить
            </p>
          )}
        </label>

        {/* Step 2: Secret Passphrase */}
        <div className="rounded-2xl border border-[#C9A86A]/30 bg-[#11192A]/85 p-4">
          <label className="block">
            <span className="flex items-center gap-1.5 text-xs tracking-wider text-[#C9A86A] uppercase">
              <KeyRound className="h-3.5 w-3.5" />
              2. Секретный код для мамы
            </span>
            <input
              type="text"
              value={passphrase}
              onChange={(e) => {
                setPassphrase(e.target.value);
                setError(null);
              }}
              placeholder="Например: 0912 или слово-пароль"
              className="mt-2 min-h-[46px] w-full rounded-xl border border-[#C9A86A]/35 bg-[#0B101B] px-3.5 py-2 text-sm text-[#F3EDE2] placeholder:text-[#F3EDE2]/35 focus:border-[#C9A86A] focus:outline-none"
            />
          </label>
          <p className="mt-2 text-[11px] leading-relaxed text-[#F3EDE2]/60">
            Этим кодом мама откроет сертификат в финале. Он не сохраняется в
            коде сайта.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-[#8E354A] bg-[#4A1624]/60 px-3.5 py-2.5 text-xs text-[#F3EDE2]">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-[#C9A86A] bg-[#C9A86A]/15 px-3.5 py-3 text-xs leading-relaxed text-[#F3EDE2]">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A86A]" />
            <span>{successMsg}</span>
          </div>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={handleEncrypt}
          className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-[#C9A86A] bg-[#C9A86A] px-5 py-3 text-sm font-semibold text-[#0B101B] shadow-lg transition hover:bg-[#D8BA80] disabled:opacity-60"
        >
          {busy ? (
            <>
              <Lock className="h-4 w-4 animate-pulse" />
              Шифруем...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              Зашифровать и скачать certificate.enc
            </>
          )}
        </button>

        <div className="rounded-xl border border-[#C9A86A]/20 bg-[#0B101B]/60 p-3.5 text-xs leading-relaxed text-[#F3EDE2]/70">
          <p className="font-medium text-[#C9A86A]">Что сделать дальше:</p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4">
            <li>
              Загрузите скачанный <code>certificate.enc</code> на GitHub в папку{' '}
              <code>public/images/</code>.
            </li>
            <li>
              Обязательно удалите открытый <code>certificate.pdf</code> из{' '}
              <code>public/images/</code> (и при желании очистите историю, если
              уже заливали его в публичный репозиторий).
            </li>
            <li>Скажите маме секретный код лично или напишите в открытке.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
