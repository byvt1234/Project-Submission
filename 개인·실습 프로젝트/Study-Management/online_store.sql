CREATE DATABASE IF NOT EXISTS online_store;
USE online_store;

CREATE TABLE member (
    id INT AUTO_INCREMENT PRIMARY KEY, -- 회원 고유 번호(자동 증가)
    username VARCHAR(50) NOT NULL UNIQUE, -- 로그인용 아이디(중복 불가)
    password VARCHAR(255) NOT NULL, -- 비밀번호(암호화 저장 권장)
    name VARCHAR(50) NOT NULL, -- 회원 실명
    email VARCHAR(100) NOT NULL UNIQUE, -- 이메일 주소(중복 불가)
    regdate DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP -- 가입 일시(자동 저장)
);

CREATE TABLE product (
    id INT AUTO_INCREMENT PRIMARY KEY, -- 상품 고유 번호
    name VARCHAR(100) NOT NULL, -- 상품명
    price INT NOT NULL, -- 상품 가격
    stock INT NOT NULL DEFAULT 0, -- 재고 수량
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP -- 상품 등록일
);

CREATE TABLE order_header (
    id INT AUTO_INCREMENT PRIMARY KEY, -- 주문 고유 번호
    member_id INT NOT NULL, -- 주문한 회원 ID
    total_price INT NOT NULL, -- 주문 전체 금액(모든 상품 합계)
    status VARCHAR(20) NOT NULL DEFAULT 'ready', -- 주문 상태(ready/paid/shipping/done/cancel)
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 주문 생성 일시
    FOREIGN KEY (member_id) REFERENCES member(id)
);

CREATE TABLE order_item (
    id INT AUTO_INCREMENT PRIMARY KEY, -- 주문 상세 항목 고유 번호
    order_id INT NOT NULL, -- 주문 번호
    product_id INT NOT NULL, -- 주문한 상품 ID
    quantity INT NOT NULL, -- 주문한 상품 수량
    price INT NOT NULL, -- 주문 당시 상품 가격
    FOREIGN KEY (order_id) REFERENCES order_header(id),
    FOREIGN KEY (product_id) REFERENCES product(id)
);

CREATE TABLE payment (
    id INT AUTO_INCREMENT PRIMARY KEY, -- 결제 고유 번호
    order_id INT NOT NULL UNIQUE, -- 주문 번호(주문 1건당 결제 1건 → 1:1 관계)
    method VARCHAR(20) NOT NULL, -- 결제 방식(card / bank 등)
    paid_amount INT NOT NULL, -- 실제 결제 금액
    paid_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 결제 일시
    FOREIGN KEY (order_id) REFERENCES order_header(id)
);


insert into product (name, price, stock)
values
    ('무선 마우스', 15000, 10),
    ('기계식 키보드', 45000, 5),
    ('usb 충전 케이블', 8000, 0);
    
select * from member;
select * from product;
select * from order_header;
select * from order_item;
select * from payment;

