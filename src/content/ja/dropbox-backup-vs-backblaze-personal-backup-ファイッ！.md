---
title: "Dropbox Backup vs Backblaze Personal Backup ファイッ！"
date: 2022-04-23
updated: 2026-04-30
lang: ja
slug: "dropbox-backup-vs-backblaze-personal-backup-ファイッ！"
tags:
  - "backblaze"
  - "dropbox"
  - "kaizen"
  - "バックアップ"
thumbnail: "/assets/images/dropbox-backup-vs-backblaze-personal-backup-ファイッ！/a11b4bb3ba448d1fa402ac3dc62cc91f.jpg"
---

クラウドサービス大手の **[Dropbox](https://www.dropbox.com/backup)** が、クラウドバックアップを単品で商品化しました。

そこで気になるのが、バックアップとして孤高の存在だった **[Backblaze](https://www.backblaze.com/free-trial.html)** との違いです。

この違いを少し見ていきましょう。先に結論を言ってしまえば、Backblaze の圧勝です。

## 料金

|  | 年(円/税込) | 月(円/税込) |
| --- | --- | --- |
| Dropbox Backup | 7920 | 825 |
| Backblaze Personal Backup | 8961(70＄) | 896(7＄) |
| Backblaze (ソースネクスト) | 3740 |  |

*料金比較*

一見 Dropbox の方が安そうですが、当時は[ソースネクスト](https://www.sourcenext.com/product/pc/sys/pc_sys_000789/)を介して買うと Backblaze のほうが半額近いお値段になりました。

> 2026年4月現在、残念ながらソースネクストが Backblaze の取り扱いを終了してしまいました。
>
> また、一人あたりのバックアップ容量が増え続けていることや、HDD から SSD に移行されているのもあり、度々値上がりします。こちらの価格には間違いがある可能性があります。

## 容量

容量はどちらも **無制限** です。ただし、Dropbox は1つのファイルサイズが最大 2TB という制限があります。

ユーザーからすれば喜ばしいことですが、AOSBOX や Google フォトなど、数多のサービスが容量無制限を維持できず、制限を設けた歴史があるのもまた事実です。

これらのサービスは大丈夫なんでしょうか？

その心配を払拭するにはクラウド **ストレージ** とクラウド **バックアップ** の違いを理解する必要があります。

## どこまで保存できるか？

違いを説明する前に、PC のどのストレージまでバックアップできるのか確認しましょう。

いくら無制限といっても、C ドライブのみしかバックアップできないとしたら意味がありません。

### Backblaze

![](/assets/images/dropbox-backup-vs-backblaze-personal-backup-ファイッ！/0031d8ce5fd30700e8131ef7f2b5103d.jpg)

増設から外付けストレージにいたるまで、PC に繋がっていれば全部 OK。OneDrive などに保存してあるものもバックアップできます。

バックアップから除外したいフォルダやファイル拡張子の指定を細かくできるのも嬉しいところ。

### Dropbox Backup

![](/assets/images/dropbox-backup-vs-backblaze-personal-backup-ファイッ！/015d5b9ac2ce99700c3123ec1b65bb6d-2.jpg)

ご覧の通り、`C:\Users\ユーザー名\Dropbox\PC` の中にあるデータをバックアップするようです。外付けドライブはバックアップできます。

Backblaze と比べるとバックアップ範囲が非常に狭いです。多くのストレージを使用している方にとっては、かなり残念な仕様です。

## 機能

基本は両方とも同じです。PC 内のあらゆるデータを、 **データが PC にある間** ずっと保管します。

そして、PC からデータが消えたときは **その日から30日間** だけ保存してくれます。それが過ぎたら **サーバーから削除** されます。

> これがストレージとバックアップの大きな違いです。
>
> 容量無制限だし 10TB くらい写真保存しちゃおうと思っても、そもそも PC に 10TB の HDD なり SSD が必要で、さらにその HDD が壊れたら30日後にはバックアップからもデータが消えてしまいます。

## リストア

![](/assets/images/dropbox-backup-vs-backblaze-personal-backup-ファイッ！/5750a51d67d820bb7a4e1536ca685efd-2.jpg)

お互い遜色なしです。

ブラウザから欲しいファイルだけリストアすることもできますし、30日以内なら、日付を指定して遡ることもできます。

## 冗長性

バックアップというのは最後の要なので、どこまで最悪の事態が考えられているかは非常に重要です。

これはサーバーが壊れるといったサービス側の問題ではなく、リストアできる PC が手元にない、というようなユーザー側の問題のお話です。

### Backblaze

PC が壊れてから30日が経ちそうだが、 **データを保存するための PC が用意できていない** となったとき、Backblaze には5つの選択肢があります。

- Web からデータを閲覧・リストアできる。
- 年額 +24＄ で、削除までの期間を **1年** に延長できる。
- 追加課金で、データを **永続保存** できる。
- Backblaze B2 にデータを移行できる。
- 最大 8TB まで、データ入りの **ハードドライブ** を送ってもらえる。

特にハードドライブでの復元まで用意されているのは、かなり本気度を感じます。

### Dropbox Backup

- Web からデータを閲覧・リストアできる。
- 従来の Dropbox Professional プランなら、削除までの期間を180日まで延長できる。
- Dropbox 上のファイルとして扱える。

ただし、Dropbox Backup 単体で見たときの選択肢は少なめです。

バックアップ機能だけ使いたい人間にとっては、少し分かりにくい印象です。

## サービスが今後長く続くのか？

一番わかりやすいサービスが何年続いているか？だけ見てみましょう。

### Backblaze

- 4月20日に **15周年** を迎えた。
- 保存しているデータは **2EB** を超えている。
- 大容量データを長期保存するノウハウは十分にある。

### Dropbox Backup

- Dropbox 自体は **13年** 続いている。
- IT 企業としてはベテラン。
- Dropbox Backup の前身となる機能が追加されたのは2020年6月。
- 容量無制限バックアップのノウハウは、Backblaze と比べるとまだ少し心配。

### 参考

- [We’re Turning 15 Today!](https://www.backblaze.com/blog/were-turning-15-today/)
- [About Dropbox](https://aem.dropbox.com/cms/content/dam/dropbox/www/en-us/about/company-info/DBX_FactSheet.pdf)

## まとめ

Dropbox Backup はまだまだ生まれたばかり。今後に期待です。
