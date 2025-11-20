// Minimal Tree-sitter grammar for Aardio, based on the official docs
// and examples in doc/language-reference and example/aardio.

module.exports = grammar({
  name: "aardio",

  extras: $ => [
    /\s/,
    $.comment,
  ],

  conflicts: $ => [
    [$.return_statement, $.block],
    [$.block, $.table_constructor],
    [$.call_expression, $.expression_statement],
    [$._expression, $.expression_statement],
    [$.assignment_expression, $.field_assignment],
    [$.if_statement],
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat($._statement),

    _statement: $ => choice(
      $.block,
      $.if_statement,
      $.while_statement,
      $.for_statement,
      $.select_statement,
      $.try_statement,
      $.class_declaration,
      $.function_declaration,
      $.return_statement,
      $.break_statement,
      $.continue_statement,
      $.var_declaration,
      $.expression_statement,
      $.namespace_declaration,
      $.import_statement,
      $.with_statement,
    ),

    block: $ => choice(
      seq("{", repeat($._statement), "}"),
      seq("begin", repeat($._statement), "end"),
    ),

    if_statement: $ => prec.right(seq(
      "if",
      $._expression,
      $._statement,
      repeat($.elseif_clause),
      optional($.else_clause),
    )),

    elseif_clause: $ => seq(
      "elseif",
      $._expression,
      $._statement,
    ),

    else_clause: $ => seq(
      "else",
      $._statement,
    ),

    while_statement: $ => seq(
      "while",
      $._expression,
      optional(seq("do")),
      $._statement,
    ),

    for_statement: $ => seq(
      "for",
      field("left", choice(
        $.identifier,
        seq($.identifier, ",", $.identifier),
      )),
      "in",
      field("iterable", $._expression),
      $._statement,
    ),

    select_statement: $ => seq(
      "select",
      $._expression,
      "{",
      repeat($.case_clause),
      optional($.else_clause),
      "}",
    ),

    case_clause: $ => seq(
      "case",
      $._expression,
      $._statement,
    ),

    try_statement: $ => seq(
      "try",
      $._statement,
      "catch",
      $._statement,
    ),

    class_declaration: $ => seq(
      "class",
      field("name", $.identifier),
      $.class_body,
    ),

    class_body: $ => seq(
      "{",
      repeat($.class_member),
      "}",
    ),

    class_member: $ => choice(
      $.ctor_declaration,
      $.field_declaration,
      $.method_declaration,
    ),

    ctor_declaration: $ => seq(
      "ctor",
      field("parameters", $.parameter_list),
      $.block,
    ),

    field_declaration: $ => seq(
      field("name", $.identifier),
      "=",
      field("value", $._expression),
      optional(";"),
    ),

    method_declaration: $ => seq(
      field("name", $.identifier),
      "=",
      "function",
      field("parameters", $.parameter_list),
      $.block,
    ),

    function_declaration: $ => seq(
      "function",
      field("name", $.identifier),
      field("parameters", $.parameter_list),
      $.block,
    ),

    lambda_expression: $ => seq(
      choice("lambda", "λ"),
      field("parameters", $.parameter_list),
      $.block,
    ),

    parameter_list: $ => seq(
      "(",
      optional(seq(
        sepBy1(",", choice($.identifier, "...")),
      )),
      ")",
    ),

    return_statement: $ => choice(
      // return with one or more expressions (semicolon optional)
      seq(
        "return",
        sepBy1(",", $._expression),
        optional(";"),
      ),
      // plain return with explicit semicolon
      seq(
        "return",
        ";",
      ),
    ),

    break_statement: $ => seq(
      "break",
      optional(";"),
    ),

    continue_statement: $ => seq(
      "continue",
      optional(";"),
    ),

    var_declaration: $ => seq(
      "var",
      choice(
        seq("function", field("name", $.identifier), $.parameter_list, $.block),
        seq(
          field("name", $.identifier),
          optional(seq(
            "=",
            field("value", $._expression),
          )),
        ),
      ),
      optional(";"),
    ),

    namespace_declaration: $ => seq(
      "namespace",
      field("name", $.identifier),
      $.block,
    ),

    import_statement: $ => seq(
      "import",
      $._expression,
      optional(";"),
    ),

    with_statement: $ => seq(
      "with",
      $._expression,
      $._statement,
    ),

    expression_statement: $ => choice(
      $.assignment_expression,
      seq($.call_expression, optional(";")),
    ),

    _expression: $ => choice(
      $.binary_expression,
      $.unary_expression,
      $.call_expression,
      $.member_expression,
      $.index_expression,
      $.table_constructor,
      $.lambda_expression,
      $.identifier,
      $.number,
      $.string,
      $.true,
      $.false,
      $.null,
      $.parenthesized_expression,
    ),

    assignment_expression: $ => prec.right(seq(
      field("left", choice($.identifier, $.member_expression, $.index_expression)),
      choice("=", "+=", "-=", "*=", "/=", "%="),
      field("right", $._expression),
      ";",
    )),

    binary_expression: $ => choice(
      ...binaryOperatorRules($)
    ),

    unary_expression: $ => prec.left(seq(
      choice("-", "!", "not"),
      $._expression,
    )),

    call_expression: $ => prec.left(2, seq(
      field("function", choice($.identifier, $.member_expression, $.index_expression)),
      field("arguments", $.argument_list),
    )),

    argument_list: $ => seq(
      "(",
      optional(sepBy1(",", $._expression)),
      ")",
    ),

    member_expression: $ => prec.left(2, seq(
      field("object", $._expression),
      ".",
      field("property", $.identifier),
    )),

    index_expression: $ => prec.left(2, seq(
      field("table", $._expression),
      "[",
      field("index", $._expression),
      "]",
    )),

    table_constructor: $ => seq(
      "{",
      optional(sepBy1(choice(";", ","), choice(
        $.field_assignment,
        $._expression,
      ))),
      optional(choice(";", ",")),
      "}",
    ),

    field_assignment: $ => choice(
      seq(
        field("key", $.identifier),
        "=",
        field("value", $._expression),
      ),
      seq(
        "[",
        field("key_expr", $._expression),
        "]",
        "=",
        field("value", $._expression),
      ),
    ),

    parenthesized_expression: $ => seq(
      "(",
      $._expression,
      ")",
    ),

    identifier: $ => /[A-Za-z_\u00A1-\uFFFF][A-Za-z0-9_\u00A1-\uFFFF]*/,

    number: $ => /[0-9]+(\.[0-9]+)?/,

    string: $ => choice(
      seq("\"", repeat(choice(/[^"\\]+/, /\\./)), "\""),
      seq("'", repeat(choice(/[^'\\]+/, /\\./)), "'"),
      seq("`", repeat(/[^`]+/), "`"),
    ),

    true: $ => "true",
    false: $ => "false",
    null: $ => "null",

    comment: $ => token(choice(
      seq("//", /.*/),
      seq(
        "/*",
        /[^*]*\*+([^/*][^*]*\*+)*/,
        "/",
      ),
    )),
  },
});

function sepBy1(sep, rule) {
  return seq(rule, repeat(seq(sep, rule)));
}

function binaryOperatorRules($) {
  const table = [
    ["or", "||"],
    ["and", "&&"],
    ["==", "!=", "<", "<=", ">", ">="],
    ["+", "-"],
    ["*", "/", "%"],
    [".."],
  ];

  const result = [];
  let precedence = 1;
  for (const operators of table) {
    result.push(prec.left(precedence, seq(
      field("left", $._expression),
      field("operator", choice(...operators)),
      field("right", $._expression),
    )));
    precedence++;
  }
  return result;
}
