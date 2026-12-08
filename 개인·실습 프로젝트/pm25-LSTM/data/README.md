# 데이터 준비

- 출처: [UCI Beijing PM2.5](https://archive.ics.uci.edu/dataset/381/beijing+pm2+5+data)
- 라이선스: CC BY 4.0. 재배포 시 출처와 라이선스를 표시하세요.
- 파일: `raw/PRSA_data_2010.1.1-2014.12.31.csv`
- 기간: 2010-01-01 ~ 2014-12-31, 시간 단위.
- Download로 받은 ZIP을 압축 해제하고 위 위치에 CSV를 저장합니다.
- CSV는 원본 그대로 보관합니다. 원본 파일은 Git에 포함하지 않습니다.
- PM2.5는 베이징 미국 대사관, 기상 정보는 수도 국제공항 관측으로 위치가 다릅니다.
- 참고 연구: Liang et al. (2015), Assessing Beijing's PM2.5 pollution: severity, weather impact, APEC and winter heating.

사용 변수는 pm2.5(µg/m³), TEMP(°C), DEWP(°C), PRES(hPa), cbwd(풍향)입니다.
cbwd의 NE/NW/SE/cv는 원본 범주 코드 그대로 one-hot encoding합니다.
year/month/day/hour는 시각을 구성하며 No는 행 식별자여서 입력하지 않습니다.
Iws/Is/Ir는 이번 실험에서 사용하지 않습니다.
