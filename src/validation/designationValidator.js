
import Joi from "joi";

export const createDesignationValidator = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required()
    .messages({
      "string.empty": "Designation name is required",
      "any.required": "Designation name is required",
    }),

  nameHi: Joi.string()
    .trim()
    .max(100)
    .allow("", null),

  code: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9_]+$/)
    .min(3)
    .max(100)
    .required()
    .messages({
      "string.pattern.base":
        "Code can contain only uppercase letters, numbers and underscores",
      "any.required": "Designation code is required",
    }),

  level: Joi.string()
    .valid(
      "NATIONAL",
      "STATE",
      "DISTRICT",
      "NAGAR_NIKAY",
      "BLOCK",
      "GRAM_PANCHAYAT",
      "TEHSIL"
    )
    .required(),

  maxMembers: Joi.number()
    .integer()
    .min(1)
    .required(),

  tenureMonths: Joi.number()
    .integer()
    .min(1)
    .required(),

  description: Joi.string()
    .trim()
    .max(500)
    .allow("", null),

  displayOrder: Joi.number()
    .integer()
    .min(0)
    .default(0),
}).unknown(false);


export const updateDesignationValidator = Joi.object({
  name: Joi.string().trim().min(2).max(100),

  nameHi: Joi.string().trim().max(100).allow("", null),

  code: Joi.string()
    .trim()
    .uppercase()
    .min(3)
    .max(100)
    .pattern(/^[A-Z0-9_]+$/),

  level: Joi.string().valid(
    "NATIONAL",
    "STATE",
    "DISTRICT",
    "NAGAR_NIKAY",
    "BLOCK",
    "GRAM_PANCHAYAT",
    "TEHSIL"
  ),

  maxMembers: Joi.number().integer().min(1),

  tenureMonths: Joi.number().integer().min(1),

  description: Joi.string().trim().max(500).allow("", null),

  displayOrder: Joi.number().integer().min(0),

  isActive: Joi.boolean(),
})
  .min(1)
  .unknown(false);