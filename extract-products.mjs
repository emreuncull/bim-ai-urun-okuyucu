export default async (req) => {
  if (req.method !== "POST") return new Response(JSON.stringify({error:"POST gerekli"}), {status:405,headers:{"Content-Type":"application/json"}});
  try {
    const {image} = JSON.parse(req.body || "{}");
    if (!image || !image.startsWith("data:image/")) throw new Error("Fotoğraf bulunamadı.");

    const schema = {
      type:"object",
      additionalProperties:false,
      properties:{
        products:{
          type:"array",
          items:{
            type:"object",
            additionalProperties:false,
            properties:{
              kod:{type:"string"},
              adi:{type:"string"},
              adet:{type:"integer"},
              fiyat:{type:["number","null"]},
              confidence:{type:"number"}
            },
            required:["kod","adi","adet","fiyat","confidence"]
          }
        }
      },
      required:["products"]
    };

    const prompt = `
Bu görsel bir market/süpermarket sipariş ekranının fotoğrafıdır. Görevin görseldeki TÜM ürün satırlarını tabloya aktarmaktır.

ÇOK ÖNEMLİ:
- Görseldeki ürün adlarını insan gibi görsel olarak oku; klasik OCR mantığıyla kelime uydurma.
- Her satırda "Ürün Kodu", "Açıklama", "Etiket Tipi", "Miktar", "Fiyat" alanları bulunabilir.
- "adi" alanına SADECE ürünün AÇIKLAMA/ÜRÜN ADI sütunundaki metni yaz.
- "Ürün Kodu", "Etiket Tipi", "Miktar", "Fiyat", ekran başlıkları veya başka satırların metinlerini ürün adına KESİNLİKLE ekleme.
- Türkçe karakterleri koru: Ç, Ğ, İ, Ö, Ş, Ü.
- Ürün adı kısaltılmışsa görselde nasıl yazıyorsa öyle bırak. Örneğin "SIVI BUL. DETER. 650 ML" gibi bir ifade görüyorsan bunu "Sıvı bulaşık deterjanı" diye tahmin ederek değiştirme.
- Kodları soldaki ürün kodu alanından aynen oku. Baştaki sıfırlar varsa koru.
- Fiyatı sağdaki Fiyat alanından oku. Virgüllü fiyatları sayıya çevir.
- Miktarı Miktar alanından oku; yoksa 1 kabul et.
- Bir fotoğrafta kaç ürün satırı varsa hepsini döndür.
- Aynı ürün iki kez görünüyorsa iki ayrı satır olarak döndür; birleştirme yapma.
- Görselde okunamayan bir karakter varsa tahmin etmek yerine en yakın görünen metni yaz; "adi" alanını boş bırakma.
- confidence 0 ile 1 arasında olsun. Ürün adı ve kodu net görünüyorsa yüksek ver.
- SADECE JSON şemasına uygun sonuç üret.
`;

    const body = {
      model: process.env.OPENAI_MODEL || "gpt-5.6-luna",
      store:false,
      input:[{
        role:"user",
        content:[
          {type:"input_text", text:prompt},
          {type:"input_image", image_url:image, detail:"high"}
        ]
      }],
      reasoning:{effort:"low"},
      text:{
        verbosity:"low",
        format:{
          type:"json_schema",
          name:"product_list",
          strict:true,
          schema
        }
      }
    };

    const api = await fetch("https://api.openai.com/v1/responses", {
      method:"POST",
      headers:{
        "Content-Type":"application/json",
        "Authorization":`Bearer ${process.env.OPENAI_API_KEY}`
      },
      body:JSON.stringify(body)
    });

    const data=await api.json();
    if(!api.ok) throw new Error(data?.error?.message || "OpenAI API hatası");

    let text="";
    if (typeof data.output_text==="string") text=data.output_text;
    else {
      const msgs=data.output||[];
      for(const item of msgs) for(const c of (item.content||[])) if(c.type==="output_text") text+=c.text||"";
    }
    if(!text) throw new Error("AI boş sonuç döndürdü.");
    const result=JSON.parse(text);

    // Basic server-side cleanup/validation.
    result.products=(result.products||[]).filter(p=>p && p.kod && p.adi).map(p=>({
      kod:String(p.kod).trim(),
      adi:String(p.adi).replace(/\s+/g," ").trim(),
      adet:Number.isFinite(p.adet)&&p.adet>0?Math.round(p.adet):1,
      fiyat:p.fiyat==null?null:Number(p.fiyat),
      confidence:Math.max(0,Math.min(1,Number(p.confidence)||0))
    }));
    return new Response(JSON.stringify(result),{status:200,headers:{"Content-Type":"application/json"}});
  } catch(e) {
    return new Response(JSON.stringify({error:e.message||"Bilinmeyen hata"}),{status:500,headers:{"Content-Type":"application/json"}});
  }
};