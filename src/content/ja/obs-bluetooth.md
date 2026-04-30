---
title: "OBSを起動するとBluetoothイヤホンから音が聞こえなくなる現象"
date: 2020-11-13
updated: 2026-04-30
lang: ja
slug: "obsを起動するとbluetoothイヤホンから音が聞こえなくな"
tags:
  - "bluetooth"
  - "obs"
  - "troubleshooting"
  - "ワイヤレスイヤホン"
thumbnail: "/assets/images/obsを起動するとbluetoothイヤホンから音が聞こえなくな/a11b4bb3ba448d1fa402ac3dc62cc91f.jpg"
---

## 症状

- PCでBluetoothイヤホンを使っている
- **OBS** を起動すると音がブツブツ途切れる
- または、音が全く聞こえなくなる

## 原因

[OBSのフォーラム](https://obsproject.com/forum/threads/getting-no-audio-using-bluetooth-skullcandies.62609/page-2#post-370822) での回答によれば、多くのBluetoothヘッドセットは受信と送信を同時に行うことができません。

- Bluetoothイヤホンの再生側
- Bluetoothイヤホンのマイク側

OBSにどちらかが入力されると、片方が切断されてしまうようです。

同じような症状は **VoiceMeeter Banana** でも発生しており、ソフト上でミキサーをかける系のものとBluetoothは相性が悪いようです。

詳しい解説は [新VIPで初心者がゲーム実況するには](https://vip-jikkyo.net/obs-bluetooth-headset) が参考になります。

## 解決方法

Bluetoothヘッドセットのマイク機能を無効にして、Bluetoothでの通信を再生のみにします。

![Bluetoothデバイスのマイクを無効化](/assets/images/obsを起動するとbluetoothイヤホンから音が聞こえなくな/98e27615d4a3591b834507ac5b28ffb5.jpg)

- タスクバーのサウンドアイコンを右クリック
- **録音デバイス** をクリック
- Bluetoothヘッドセットのマイクを右クリック
- **無効** をクリック
- Bluetoothヘッドセットを複数接続している場合はすべて無効にする

## 注意点

- この方法では、Bluetoothヘッドセット側のマイクは使えなくなる
- マイクを使う場合は、別のマイクを用意する
