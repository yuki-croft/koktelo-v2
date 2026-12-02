package com.koktelo.catalog.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class CocktailSourceConverter implements AttributeConverter<CocktailSource, String> {

    @Override
    public String convertToDatabaseColumn(CocktailSource source) {
        return source == null ? null : source.value();
    }

    @Override
    public CocktailSource convertToEntityAttribute(String value) {
        return value == null ? null : CocktailSource.fromValue(value);
    }
}
