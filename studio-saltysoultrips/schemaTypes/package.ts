import {defineField, defineType, isReference} from 'sanity'

export const packageSchema = defineType({
  name: 'package',
  title: 'Packages',
  type: 'document',
  fieldsets: [
    {
      name: 'seo',
      title: 'SEO & Metadata',
      options: {collapsible: true, collapsed: false},
    },
  ],
  fields: [
    defineField({
      name: 'destinations',
      title: 'Guías de destino',
      type: 'array',
      description: 'Elige primero el destino principal. Si falta una guía, créala desde aquí y publícala en ambos idiomas antes de publicar el paquete.',
      of: [{type: 'reference', to: [{type: 'destination'}], options: {filter: 'showOnWeb == true'}}],
      validation: (rule) => rule.required().min(1).unique().custom(async (refs, context) => {
        if (!refs?.length) return 'Vincula al menos un destino.'
        const ids = refs.filter(isReference).map((item) => item._ref)
        if (ids.length !== refs.length) return 'Revisa los destinos seleccionados.'
        const client = context.getClient({apiVersion: '2025-02-19'}).withConfig({perspective: 'published'})
        const count = await client.fetch(
          'count(*[_type == "destination" && _id in $ids && showOnWeb == true && length(slug.current) > 0 && length(name) > 0 && length(intro) > 0 && length(name_en) > 0 && length(intro_en) > 0 && count(about_en) > 0])',
          {ids},
        )
        return count === ids.length || 'Publica las guías en español e inglés y activa «Publicar en la web».'
      }),
    }),
    defineField({
      name: 'validUntil',
      title: 'Válido hasta (última salida)',
      type: 'date',
      options: {dateFormat: 'DD/MM/YYYY'},
      description:
        'Para paquetes con salida fija (por ejemplo, de otra agencia): fecha de la última salida. Al día siguiente el paquete se retira solo de la web y su URL lleva a la guía del destino. Déjalo VACÍO si el viaje es vuestro y se puede repetir: así no caduca nunca. Para recuperar un paquete retirado, borra esta fecha y publica.',
    }),
    defineField({
      name: 'priceAmount',
      title: 'Precio numérico (EUR)',
      type: 'number',
      description:
        'Sin separador de miles. Ejemplo: 1847.50. Debe coincidir con el precio visible.',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'priceBasis',
      title: 'Base del precio',
      type: 'string',
      options: {
        list: [
          {title: 'Por persona', value: 'person'},
          {title: 'Por grupo', value: 'group'},
        ],
      },
    }),
    defineField({
      name: 'title',
      title: 'Title (ES)',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'title_en',
      title: 'Title (EN)',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'continent',
      title: 'Continent',
      type: 'string',
      options: {
        list: [
          {title: 'Europa', value: 'europa'},
          {title: 'América', value: 'america'},
          {title: 'Asia', value: 'asia'},
          {title: 'África', value: 'africa'},
          {title: 'Oceanía', value: 'oceania'},
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'country',
      title: 'País / Países (ES)',
      type: 'string',
      description: 'Ej: "España", "Japón", o si son varios sepáralos con coma: "Japón, Indonesia"',
    }),
    defineField({
      name: 'country_en',
      title: 'Country / Countries (EN)',
      type: 'string',
      description: 'E.g. "Spain", "Japan", or separate multiple with comma: "Japan, Indonesia"',
    }),
    defineField({
      name: 'countries',
      title: 'Países en etiquetas (ES - Opcional)',
      type: 'array',
      of: [{type: 'string'}],
      options: { layout: 'tags' },
      description: 'Si prefieres añadirlos con etiquetas pulsando Enter (ej: Japón [Enter], Indonesia [Enter])',
    }),
    defineField({
      name: 'countries_en',
      title: 'Countries in tags (EN - Optional)',
      type: 'array',
      of: [{type: 'string'}],
      options: { layout: 'tags' },
      description: 'Optional tag list for English country names',
    }),
    defineField({
      name: 'type',
      title: 'Type',
      type: 'array',
      of: [{type: 'string'}],
      options: {
        list: [
          {title: 'Verano', value: 'verano'},
          {title: 'Invierno', value: 'invierno'},
          {title: 'Aventura', value: 'aventura'},
          {title: 'Relax', value: 'relax'},
          {title: 'Luna de Miel', value: 'luna-de-miel'},
          {title: 'Cultural', value: 'cultural'},
          {title: 'En tren', value: 'tren'},
          {title: 'Circuito organizado', value: 'circuito'},
          {title: 'Fiestas y tradiciones', value: 'fiestas'},
          {title: 'Costa y pueblos', value: 'costa'},
          {title: 'Naturaleza', value: 'naturaleza'},
          {title: 'Patrimonio histórico', value: 'patrimonio'},
          {title: 'Familia', value: 'familia'},
          {title: 'Parques Temáticos', value: 'parques'},
          {title: 'Escapada Navideña', value: 'escapada-navidena'},
          {title: 'Crucero', value: 'crucero'},
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'shortDescription',
      title: 'Short Description (ES)',
      type: 'text',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'shortDescription_en',
      title: 'Short Description (EN)',
      type: 'text',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'longDescription',
      title: 'Long Description (ES)',
      type: 'text',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'longDescription_en',
      title: 'Long Description (EN)',
      type: 'text',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'priceInfo',
      title: 'Price Info (ES)',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'priceInfo_en',
      title: 'Price Info (EN)',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'image',
      title: 'Hero Image',
      type: 'image',
      options: {
        hotspot: true,
      },
      fields: [
        {
          name: 'alt',
          type: 'string',
          title: 'Alternative Text (SEO)',
          description: 'Important for SEO and accessibility (e.g. "Pareja en Maldivas").',
        },
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'flyerImage',
      title: 'Flyer Image',
      type: 'image',
      options: {
        hotspot: true,
      },
      fields: [
        {
          name: 'alt',
          type: 'string',
          title: 'Alternative Text (SEO)',
        },
      ],
    }),
    defineField({
      name: 'seoTitle',
      title: 'SEO Title (ES)',
      type: 'string',
      fieldset: 'seo',
      description: 'Ideal length: 50-60 characters',
    }),
    defineField({
      name: 'seoTitle_en',
      title: 'SEO Title (EN)',
      type: 'string',
      fieldset: 'seo',
    }),
    defineField({
      name: 'seoReviewed',
      title: 'Usar descripciones SEO revisadas (ES y EN)',
      type: 'boolean',
      fieldset: 'seo',
      description: 'Verifica los datos en ambos idiomas antes de activar. El precio se añade automáticamente.',
    }),
    defineField({
      name: 'seoDescription',
      title: 'SEO Description (ES)',
      type: 'text',
      fieldset: 'seo',
      description: 'Ideal length: 150-160 characters',
    }),
    defineField({
      name: 'seoDescription_en',
      title: 'SEO Description (EN)',
      type: 'text',
      fieldset: 'seo',
    }),
  ],
  preview: {
    select: {title: 'title', validUntil: 'validUntil', media: 'image', price: 'priceInfo'},
    prepare: ({title, validUntil, media, price}) => {
      const today = new Date().toISOString().slice(0, 10)
      const expired = validUntil && validUntil < today
      const date = validUntil ? validUntil.split('-').reverse().join('/') : null
      return {
        title: `${expired ? '⛔ ' : ''}${title || 'Sin título'}`,
        subtitle: expired
          ? `Retirado de la web (última salida ${date})`
          : date
            ? `Hasta ${date} · ${price || ''}`
            : `Sin caducidad · ${price || ''}`,
        media,
      }
    },
  },
})
