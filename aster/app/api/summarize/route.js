import { GoogleGenAI, Type } from "@google/genai";

// gemini-2.5-flash kullanımdan kaldırıldı; istersen GEMINI_MODEL ile değiştir.
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const INSTRUCTION =
  'Bu konuşma metnindeki gereksiz her şeyi at. Kullanıcının o gün yapması gereken işleri çıkar. Her bir görevi EN FAZLA 2-3 KELİME olacak şekilde (örneğin: "Faturayı öde", "Spora git", "Maili yanıtla") aşırı kısa ve net yaz. Çıktıyı sadece görev maddelerinden oluşan bir JSON dizisi (array of strings) olarak döndür, başka hiçbir açıklama veya markdown işareti ekleme.';

const fail = (error, status) => Response.json({ error }, { status });

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text) return fail("Metin boş.", 400);
  if (text.length > 10000) return fail("Metin çok uzun (en fazla 10.000 karakter).", 413);
  if (!process.env.GEMINI_API_KEY) return fail("GEMINI_API_KEY tanımlı değil.", 500);

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const res = await ai.models.generateContent({
      model: MODEL,
      contents: text,
      config: {
        systemInstruction: INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
    });
    const parsed = JSON.parse(res.text);
    const tasks = parsed.filter((t) => typeof t === "string" && t.trim()).map((t) => t.trim());
    return Response.json({ tasks });
  } catch (err) {
    console.error(err);
    return fail("Aster şu an yanıt veremedi. Biraz sonra tekrar dene.", 502);
  }
}
