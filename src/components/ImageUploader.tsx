import { useRef, useState, type ChangeEvent } from "react";
import { Upload } from "lucide-react";
import { supabase } from "../lib/supabase";

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const maxBytes = 8 * 1024 * 1024;

export function ImageUploader({
  folder,
  value,
  onUploaded,
}: {
  folder: string;
  value: string;
  onUploaded: (url: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setError("");
    if (!allowedTypes.includes(file.type)) {
      setError("Use uma imagem JPG, PNG ou WebP.");
      return;
    }
    if (file.size > maxBytes) {
      setError("A imagem deve ter no máximo 8 MB.");
      return;
    }
    if (!supabase) {
      setError("Configure o Supabase para enviar imagens.");
      return;
    }

    setUploading(true);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `${folder}/${crypto.randomUUID()}-${safeName}`;
    try {
      const { error: uploadError } = await supabase.storage
        .from("site-media")
        .upload(path, file, { cacheControl: "3600", upsert: false });

      if (uploadError) {
        setError(`Falha no upload: ${uploadError.message}`);
        return;
      }

      const { data } = supabase.storage.from("site-media").getPublicUrl(path);
      onUploaded(data.publicUrl);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Erro inesperado ao enviar a imagem.";
      setError(`Falha no upload: ${message}`);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="image-uploader">
      {value && <img src={value} alt="Pré-visualização da imagem selecionada" />}
      <button
        className="admin-upload-button"
        type="button"
        disabled={uploading}
        onClick={() => fileInputRef.current?.click()}
      >
        <Upload size={15} />
        {uploading ? "Enviando..." : value ? "Substituir imagem" : "Enviar imagem"}
      </button>
      {value && (
        <button className="admin-secondary-button" type="button" onClick={() => onUploaded("")}>
          Remover imagem
        </button>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={uploading}
        onChange={handleUpload}
        hidden
      />
      {error && <p className="admin-error" role="alert">{error}</p>}
    </div>
  );
}
