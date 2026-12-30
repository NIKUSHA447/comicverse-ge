# COMICVERSE GE

ქართული, მობილურზე მორგებული კომიქსების ბიბლიოთეკის საწყისი ვერსია.

## რა არის უკვე დამატებული
- მთავარი გვერდი და responsive დიზაინი;
- შესვლისა და თვითრეგისტრაციის ფორმები;
- Supabase Auth-თან დაკავშირების კოდი;
- პირადი ბიბლიოთეკის ცარიელი მდგომარეობა.

## Supabase-ის დაკავშირება
1. შექმენი Supabase პროექტი.
2. Project Settings → API-დან აიღე Project URL და anon/public key.
3. გახსენი `config.js` და ჩასვი ეს ორი მნიშვნელობა შესაბამის ველებში.
4. Supabase Authentication-ის URL Configuration-ში დაამატე საიტის მისამართი და Redirect URL-ები.
5. Authentication → Providers-ში ჩართე Email provider. სურვილისამებრ დატოვე ელფოსტის დადასტურება ჩართული.

**უსაფრთხოება:** არასოდეს ჩასვა `service_role` გასაღები ამ საიტში. მხოლოდ anon/public key გამოიყენე, ხოლო მონაცემებისთვის ჩართე Row Level Security (RLS). კომიქსის ფაილები არ უნდა აიტვირთოს საჯარო GitHub რეპოზიტორიაში: მათთვის საჭიროა private storage და შესაბამისი წვდომის წესები.

## GitHub Pages
Repository → Settings → Pages → Build and deployment:
- Source: Deploy from a branch
- Branch: main
- Folder: /(root)
- Save

საიტის გამოქვეყნებას შეიძლება რამდენიმე წუთი დასჭირდეს.

## შინაარსი
დაამატე მხოლოდ შენ მიერ შექმნილი ან ისეთი კომიქსები, რომელთა გავრცელების უფლებაც გაქვს. GitHub Pages-ის საიტი საჯაროდ ხელმისაწვდომია; მხოლოდ ბმულის დამალვა დაცვას არ ნიშნავს.
