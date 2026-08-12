# BİM AI Ürün Okuyucu v1

Bu sürüm klasik Tesseract OCR yerine görsel anlayabilen bir AI kullanır.
Fotoğraf -> AI -> ürün kodu / ürün adı / miktar / fiyat -> tablo -> Excel.

## Kurulum
1. Projeyi Netlify'a yükle.
2. Netlify Site settings > Environment variables bölümüne:
   OPENAI_API_KEY = kendi OpenAI API anahtarın
3. İstersen:
   OPENAI_MODEL = gpt-5.6-luna
4. Deploy et.

API anahtarını asla index.html içine koyma. Sunucu tarafındaki Netlify Function kullanır.

## Özellikler
- Kamera
- Galeri
- Tek fotoğrafta çok sayıda ürün
- Çoklu fotoğraf
- AI görsel okuma
- Ürün kodu
- Ürün adı
- Miktar
- Fiyat
- Güven skoru
- Manuel düzeltme
- Fiyata göre PM %
- PM fiyatı
- Kampanya zararı
- Excel
- Listeyi cihazda kaydetme

Not: AI API kullanımı ücretlidir. Model fiyatları kullanım miktarına göre hesaplanır.
