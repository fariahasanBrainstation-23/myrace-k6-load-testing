import http from 'k6/http';
import { check } from 'k6';

export const options = {
    vus: 3,
    iterations: 3,
};

const BASE_URL = __ENV.BSS_BASE_URL || 'https://bss.race.net.bd/myrace-master-billing';
const LOGIN_URL = `${BASE_URL}/auth/login`;
const CUSTOMER_URL = `${BASE_URL}/api/v1/billing/customer`;

const defaultHeaders = {
    'Content-Type': 'application/json',
};

// Login Payload
const loginPayload = JSON.stringify({
    username: __ENV.BSS_USERNAME || 'vikram',
    password: __ENV.BSS_PASSWORD || '1',
});

// Random Generator
function randomString(length = 6) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';

    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return result;
}

// Customer Payload
function buildCustomerPayload() {
    const random = randomString();

    return JSON.stringify({
        companyCode: 'CID000026',
        companyName: 'Load TS Company',
        entityType: 'RESELLER',
        entityEid: 'EID26000091',
        entityName: 'Load Reseller',
        businessDivision: 'PARTNER',

        connectionCategoryCode: 'CCT250001',
        connectionCategoryName: 'Home',

        billingTypeCode: 'PREPAID',
        billingTypeName: 'Prepaid',

        customerFirstName: 'Faria',
        customerLastName: 'Hasan',

        phoneNumber: `01572173764`,
        phoneNumberAllowDuplicates: true,
        phoneOtpVerifiedByAdmin: true,

        //email: `fariahasan105@yopmail.com`,
        email: `fariahasan+${randomString()}@yopmail.com`,

        divisionCode: 'DHAKA',
        divisionName: 'Dhaka',
        districtCode: 'DHAKA',
        districtName: 'Dhaka',
        thanaCode: 'DHAKA CANTT.',
        thanaName: 'Dhaka Cantt.',

        nidVerifiedByAdmin: true,
        kycVerifiedByAdmin: true,

        identificationAllowDuplicates: false,
        identificationNumber: `${Date.now()}`,

        pppoeUserId: `FariaID${random}`,
        pppoeUserPassword: `FariaPass${random}`,

        ipoeUser: false,
        status: 'ACTIVE',
    });
}

export default function () {

    // LOGIN
    const loginRes = http.post(
        LOGIN_URL,
        loginPayload,
        {
            headers: defaultHeaders,
        }
    );

    console.log(`Login Status: ${loginRes.status}`);
    console.log(`Login Response: ${loginRes.body}`);

    check(loginRes, {
        'login successful': (r) => r.status === 200,
    });

    let token = '';

    try {
        const loginJson = loginRes.json();

        token =
            loginJson.access_token ||
            loginJson.token ||
            (loginJson.data && loginJson.data.access_token);

        console.log(`Access Token: ${token}`);
    } catch (err) {
        console.error('Unable to parse login response');
        return;
    }

    // AUTH HEADER
    const authHeaders = {
        ...defaultHeaders,
        Authorization: `Bearer ${token}`,
    };

    // CUSTOMER CREATE
    const customerRes = http.post(
        CUSTOMER_URL,
        buildCustomerPayload(),
        {
            headers: authHeaders,
        }
    );

    console.log(`Customer Create Status: ${customerRes.status}`);
    console.log(`Customer Create Response: ${customerRes.body}`);

    check(customerRes, {
        'customer created': (r) =>
            r.status === 200 || r.status === 201,
    });

    try {
        const customerJson = customerRes.json();

        const customerCode =
            customerJson.customerCode ||
            (customerJson.data &&
                customerJson.data.customerCode);

        console.log(`Customer Code: ${customerCode}`);
    } catch (err) {
        console.error('Unable to parse customer creation response');
    }
}