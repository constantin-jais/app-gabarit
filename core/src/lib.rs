//! Content handling lives here; every target runs this code as WebAssembly.

use wasm_bindgen::prelude::wasm_bindgen;

/// Longest name kept in a greeting, in characters.
const MAX_NAME_CHARS: usize = 64;

/// Builds the greeting from untrusted input: control characters are dropped,
/// surrounding blanks removed and the length bounded.
#[wasm_bindgen]
#[must_use]
pub fn greet(input: &str) -> String {
    let cleaned: String = input.chars().filter(|c| !c.is_control()).collect();
    let name: String = cleaned.trim().chars().take(MAX_NAME_CHARS).collect();
    if name.is_empty() {
        "Bonjour !".to_owned()
    } else {
        format!("Bonjour, {name} !")
    }
}

#[cfg(test)]
mod tests {
    use super::{greet, MAX_NAME_CHARS};

    #[test]
    fn greets_a_trimmed_name() {
        assert_eq!(greet("  Ada \n"), "Bonjour, Ada !");
    }

    #[test]
    fn greets_nobody_when_blank() {
        assert_eq!(greet(" \t "), "Bonjour !");
    }

    #[test]
    fn bounds_the_length_on_a_character_boundary() {
        let long = "é".repeat(MAX_NAME_CHARS + 1);
        let expected = format!("Bonjour, {} !", "é".repeat(MAX_NAME_CHARS));
        assert_eq!(greet(&long), expected);
    }
}
