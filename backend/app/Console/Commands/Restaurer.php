<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;

class Restaurer extends Command
{
    protected $signature = 'sauvegarde:restaurer {fichier? : Nom du fichier, la plus récente par défaut}';

    protected $description = 'Remplace le contenu de la base par celui d\'une sauvegarde';

    public function handle(): int
    {
        $dossier = Sauvegarder::dossier();
        $fichier = $this->argument('fichier')
            ? $dossier.'/'.basename($this->argument('fichier'))
            : collect(File::glob($dossier.'/'.Sauvegarder::base()['database'].'-*.sql.gz'))->sortDesc()->first();
        if (! $fichier || ! is_file($fichier)) {
            $this->error('Sauvegarde introuvable dans '.$dossier);

            return self::FAILURE;
        }

        $base = Sauvegarder::base()['database'];
        if (! $this->confirm("Remplacer toutes les données de « $base » par ".basename($fichier).' ?')) {
            return self::FAILURE;
        }

        $sql = $dossier.'/restauration.sql';
        try {
            Sauvegarder::copier('compress.zlib://'.$fichier, $sql);
            Process::timeout(600)->env(Sauvegarder::motDePasse())->input(fopen($sql, 'rb'))->run([
                Sauvegarder::outil('mysql', 'mariadb'), ...Sauvegarder::connexion(), '--default-character-set=utf8mb4', $base,
            ])->throw();
        } finally {
            File::delete($sql);
        }
        $this->info('Base restaurée.');

        return self::SUCCESS;
    }
}
