import { NextRequest, NextResponse } from "next/server";
import {
  CUSTOMER_SESSION_COOKIE,
  findCustomerByEmail,
  getCustomerById,
  isValidEmail,
  issueCustomerOtpChallenge,
  normalizeCustomerEmail,
  signCustomerSessionToken,
  verifyCustomerOtpChallenge,
} from "@/lib/auth/customer-auth";
import { validateRussianInn } from "@/lib/integrations/dadata";
import { checkRateLimit, getClientIp, isIpBanned } from "@/lib/security/shield";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (isIpBanned(ip)) {
    return NextResponse.json({ error: "Доступ ограничен" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      step?: "request_otp" | "verify_otp";
      email?: string;
      inn?: string;
      kpp?: string;
      companyName?: string;
      contactName?: string;
      phone?: string;
      address?: string;
      consent152fz?: boolean;
      newsletterSubscribed?: boolean;
      website?: string; // honeypot
      formOpenedAt?: number;
      challengeId?: string;
      code?: string;
    };

    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json({ error: "Запрос отклонён" }, { status: 400 });
    }

    if (body.step === "request_otp") {
      if (
        typeof body.formOpenedAt === "number" &&
        Date.now() - body.formOpenedAt < 1500
      ) {
        return NextResponse.json(
          { error: "Слишком быстрая отправка формы, проверьте данные" },
          { status: 400 }
        );
      }

      const email = normalizeCustomerEmail(body.email || "");
      if (!isValidEmail(email)) {
        return NextResponse.json(
          { error: "Укажите корректный рабочий E-mail" },
          { status: 400 }
        );
      }

      const rlIp = checkRateLimit(`cust_otp_ip:${ip}`, 10, 60 * 60_000);
      if (!rlIp.allowed) {
        return NextResponse.json(
          {
            error: `Слишком много запросов кода. Повторите через ${rlIp.retryAfterSec} сек.`,
          },
          { status: 429 }
        );
      }

      const rlEmail = checkRateLimit(`cust_otp_email:${email}`, 3, 10 * 60_000);
      if (!rlEmail.allowed) {
        return NextResponse.json(
          {
            error: `Код уже отправлен на ${email}. Повторная отправка через ${rlEmail.retryAfterSec} сек.`,
          },
          { status: 429 }
        );
      }

      const existing = findCustomerByEmail(email);
      if (!existing) {
        if (body.consent152fz !== true) {
          return NextResponse.json(
            {
              error:
                "Для регистрации необходимо подтвердить согласие на обработку данных (152-ФЗ)",
            },
            { status: 400 }
          );
        }

        const innCheck = validateRussianInn(body.inn || "");
        if (!innCheck.valid) {
          return NextResponse.json(
            {
              error:
                "Введите корректный ИНН юридического лица (10 цифр) или ИП (12 цифр)",
            },
            { status: 400 }
          );
        }

        const companyName = (body.companyName || "").trim();
        if (companyName.length < 2) {
          return NextResponse.json(
            { error: "Укажите наименование организации или ИП" },
            { status: 400 }
          );
        }

        const challenge = await issueCustomerOtpChallenge({
          email,
          draft: {
            inn: innCheck.inn,
            kpp: (body.kpp || "").replace(/\D/g, "").slice(0, 9) || null,
            companyName: companyName.slice(0, 200),
            entityType: innCheck.entityType ?? undefined,
            contactName: (body.contactName || "").trim().slice(0, 120),
            contactPhone: (body.phone || "").trim().slice(0, 40),
            defaultDeliveryAddress: (body.address || "").trim().slice(0, 300),
            newsletterSubscribed: body.newsletterSubscribed === true,
            consentIp: ip,
          },
        });

        return NextResponse.json({ ok: true, ...challenge });
      }

      const challenge = await issueCustomerOtpChallenge({ email });
      return NextResponse.json({ ok: true, ...challenge });
    }

    if (body.step === "verify_otp") {
      const rlVerify = checkRateLimit(`cust_verify:${ip}`, 20, 60_000);
      if (!rlVerify.allowed) {
        return NextResponse.json(
          { error: `Слишком много попыток. Повторите через ${rlVerify.retryAfterSec} сек.` },
          { status: 429 }
        );
      }

      const verification = verifyCustomerOtpChallenge(
        String(body.challengeId || ""),
        String(body.code || "")
      );
      if (!verification.ok) {
        return NextResponse.json(
          { error: verification.error },
          { status: 401 }
        );
      }

      const profile = getCustomerById(verification.customerId);
      if (!profile) {
        return NextResponse.json(
          { error: "Профиль клиента не найден или заблокирован" },
          { status: 403 }
        );
      }

      const token = signCustomerSessionToken(verification.customerId);
      const forwardedProto = request.headers.get("x-forwarded-proto");
      const isHttps =
        forwardedProto === "https" || request.nextUrl.protocol === "https:";
      const res = NextResponse.json({
        ok: true,
        isNewCustomer: verification.isNewCustomer,
        profile,
      });
      res.cookies.set(CUSTOMER_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        maxAge: 30 * 24 * 60 * 60,
      });
      return res;
    }

    return NextResponse.json(
      { error: "Некорректный шаг авторизации" },
      { status: 400 }
    );
  } catch (err) {
    console.error("customer auth error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Ошибка входа в кабинет" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(CUSTOMER_SESSION_COOKIE);
  return res;
}
